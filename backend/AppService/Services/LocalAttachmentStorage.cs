using Microsoft.Extensions.Configuration;

namespace AppService.Services;

/// <summary>Private attachment files persisted on the VPS volume.</summary>
public sealed class LocalAttachmentStorage
{
    private readonly string root;
    public LocalAttachmentStorage(IConfiguration configuration)
    {
        root = Path.GetFullPath(configuration["Storage:BasePath"] ?? Path.Combine(AppContext.BaseDirectory, "uploads"));
        Directory.CreateDirectory(root);
        RejectLink(root);
    }

    public string ResolvePath(string storagePath, Guid ticketId)
    {
        var parts = storagePath.Split('/');
        // Compatibility with old exports that included the bucket name in the stored path.
        if (parts.Length == 4 && parts[1] == "tickets" && parts[0].Length > 0 &&
            parts[0].All(c => char.IsAsciiLetterOrDigit(c) || c is '-' or '_')) parts = parts[1..];
        if (parts.Length != 3 || parts[0] != "tickets" || parts[1] != ticketId.ToString() ||
            parts.Any(part => string.IsNullOrWhiteSpace(part) || part is "." or ".." ||
                part.Any(c => char.IsControl(c) || "\\:%<>\"|?*".Contains(c))))
            throw new InvalidDataException("Invalid attachment path.");
        var path = Path.GetFullPath(Path.Combine(root, Path.Combine(parts)));
        if (!path.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.Ordinal))
            throw new InvalidDataException("Attachment path outside storage.");
        RejectLink(root);
        var current = root;
        foreach (var part in parts) { current = Path.Combine(current, part); RejectLink(current); }
        return path;
    }

    public async Task WriteAsync(string path, Guid ticketId, Stream source, CancellationToken ct = default)
    {
        var target = ResolvePath(path, ticketId);
        Directory.CreateDirectory(Path.GetDirectoryName(target)!);
        // CreateNew prevents replacing an existing attachment.
        await using var file = new FileStream(target, FileMode.CreateNew, FileAccess.Write, FileShare.None, 81920, true);
        try
        {
            var buffer = new byte[81920];
            long total = 0;
            int read;
            while ((read = await source.ReadAsync(buffer, ct)) > 0)
            {
                total += read;
                if (total > AttachmentValidation.MaximumBytes) throw new InvalidDataException("File too large.");
                await file.WriteAsync(buffer.AsMemory(0, read), ct);
            }
            await file.FlushAsync(ct);
        }
        catch
        {
            await file.DisposeAsync();
            File.Delete(target);
            throw;
        }
    }

    public FileStream? OpenRead(string path, Guid ticketId)
    {
        var target = ResolvePath(path, ticketId);
        try { return new FileStream(target, FileMode.Open, FileAccess.Read, FileShare.Read, 81920, true); }
        catch (FileNotFoundException) { return null; }
        catch (DirectoryNotFoundException) { return null; }
    }

    public void Delete(string path, Guid ticketId) => File.Delete(ResolvePath(path, ticketId));

    private static void RejectLink(string path)
    {
        if (new FileInfo(path).LinkTarget is not null || new DirectoryInfo(path).LinkTarget is not null)
            throw new InvalidDataException("Symbolic links are not allowed in attachment storage.");
    }
}

using Microsoft.AspNetCore.Http;
using System.Text;

namespace AppService.Services;

public static class AttachmentValidation
{
    public const long MaximumBytes = 10 * 1024 * 1024;
    private static readonly Dictionary<string, string> Types = new(StringComparer.OrdinalIgnoreCase)
    {
        ["png"] = "image/png", ["jpg"] = "image/jpeg", ["jpeg"] = "image/jpeg", ["gif"] = "image/gif",
        ["webp"] = "image/webp", ["pdf"] = "application/pdf", ["txt"] = "text/plain", ["zip"] = "application/zip"
    };

    public static string ContentTypeFor(string extension) => Types.TryGetValue(extension, out var type)
        ? type : throw new InvalidDataException("Unsupported attachment type.");

    public static async Task<(string Name, string Extension, string ContentType)> ValidateAsync(IFormFile file, CancellationToken ct = default)
    {
        var name = file.FileName;
        if (file.Length <= 0 || file.Length > MaximumBytes || string.IsNullOrWhiteSpace(name) || name.Length > 200 ||
            name.Any(c => char.IsControl(c) || "/\\<>:\"|?*".Contains(c))) throw new InvalidDataException("Invalid file name or size.");
        var extension = Path.GetExtension(name).TrimStart('.').ToLowerInvariant();
        if (!Types.TryGetValue(extension, out var type)) throw new InvalidDataException("Unsupported file type.");
        await using var stream = file.OpenReadStream();
        using var buffer = new MemoryStream();
        await stream.CopyToAsync(buffer, ct);
        var bytes = buffer.ToArray();
        if (bytes.LongLength != file.Length || bytes.LongLength > MaximumBytes) throw new InvalidDataException("Invalid file size.");
        bool valid = extension switch
        {
            "png" => bytes.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
            "jpg" or "jpeg" => bytes.AsSpan().StartsWith(new byte[] { 255, 216, 255 }),
            "gif" => bytes.AsSpan().StartsWith("GIF87a"u8) || bytes.AsSpan().StartsWith("GIF89a"u8),
            "webp" => bytes.Length >= 12 && bytes.AsSpan().StartsWith("RIFF"u8) && bytes.AsSpan(8).StartsWith("WEBP"u8),
            "pdf" => bytes.AsSpan().StartsWith("%PDF-"u8),
            "zip" => bytes.AsSpan().StartsWith(new byte[] { 80, 75, 3, 4 }) || bytes.AsSpan().StartsWith(new byte[] { 80, 75, 5, 6 }),
            "txt" => IsText(bytes),
            _ => false
        };
        if (!valid) throw new InvalidDataException("File content does not match its extension.");
        return (name, extension, type);
    }

    private static bool IsText(byte[] bytes)
    {
        try { return !new UTF8Encoding(false, true).GetString(bytes).Contains('\0'); }
        catch (DecoderFallbackException) { return false; }
    }
}

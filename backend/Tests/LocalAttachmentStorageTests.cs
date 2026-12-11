using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using AppService.Services;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace Tests;

public sealed class LocalAttachmentStorageTests : IDisposable
{
    private readonly string root = Path.Combine(Path.GetTempPath(), $"keytickets-storage-{Guid.NewGuid():N}");
    private IConfiguration Config() => new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
    { ["Storage:BasePath"] = root, ["Jwt:Key"] = "test-only-attachment-signing-key-at-least-32-bytes" }).Build();

    [Fact]
    public async Task Files_survive_storage_recreation_and_can_be_deleted()
    {
        var ticketId = Guid.NewGuid();
        var path = $"tickets/{ticketId}/{Guid.NewGuid():N}.txt";
        await new LocalAttachmentStorage(Config()).WriteAsync(path, ticketId, new MemoryStream(Encoding.UTF8.GetBytes("persisted")));
        var reopened = new LocalAttachmentStorage(Config());
        using (var content = reopened.OpenRead(path, ticketId))
        {
            Assert.NotNull(content);
            Assert.Equal("persisted", await new StreamReader(content!).ReadToEndAsync());
        }
        reopened.Delete(path, ticketId);
        Assert.Null(reopened.OpenRead(path, ticketId));
    }

    [Theory]
    [InlineData("../outside.txt")]
    [InlineData("/etc/passwd")]
    [InlineData("tickets/{id}/../outside.txt")]
    [InlineData("tickets/{id}/%2e%2e.txt")]
    [InlineData("tickets/{id}/..\\outside.txt")]
    public void Paths_cannot_escape_the_volume(string path)
    {
        var ticket = Guid.NewGuid();
        Assert.Throws<InvalidDataException>(() => new LocalAttachmentStorage(Config()).ResolvePath(path.Replace("{id}", ticket.ToString()), ticket));
    }

    [Fact]
    public async Task Exported_bucket_prefix_is_compatible_without_rewriting_database_records()
    {
        var ticketId = Guid.NewGuid();
        var storage = new LocalAttachmentStorage(Config());
        var path = $"tickets/{ticketId}/legacy-file.txt";
        await storage.WriteAsync(path, ticketId, new MemoryStream(Encoding.UTF8.GetBytes("old attachment")));
        using var stream = storage.OpenRead("task-bucket/" + path, ticketId);
        Assert.NotNull(stream);
    }

    [Fact]
    public async Task Existing_files_are_never_overwritten()
    {
        var ticketId = Guid.NewGuid();
        var path = $"tickets/{ticketId}/file.txt";
        var storage = new LocalAttachmentStorage(Config());
        await storage.WriteAsync(path, ticketId, new MemoryStream(Encoding.UTF8.GetBytes("original")));
        await Assert.ThrowsAsync<IOException>(() => storage.WriteAsync(path, ticketId, new MemoryStream(Encoding.UTF8.GetBytes("replacement"))));
        using var stream = storage.OpenRead(path, ticketId);
        Assert.Equal("original", await new StreamReader(stream!).ReadToEndAsync());
    }

    [Fact]
    public void Signed_links_are_bound_to_the_attachment_and_expire()
    {
        var clock = new Clock();
        var links = new AttachmentLinks(Config(), clock);
        var id = Guid.NewGuid();
        var query = QueryHelpers.ParseQuery(new Uri("https://tickets.test" + links.Create(id)).Query);
        var expires = long.Parse(query["expires"].ToString());
        var signature = query["signature"].ToString();
        Assert.True(links.Validate(id, expires, signature));
        Assert.False(links.Validate(Guid.NewGuid(), expires, signature));
        Assert.False(links.Validate(id, expires + 1, signature));
        Assert.False(links.Validate(id, expires, new string('x', 64)));
        clock.Now = clock.Now.AddMinutes(6);
        Assert.False(links.Validate(id, expires, signature));
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = new(2026, 11, 12, 0, 0, 0, TimeSpan.Zero);
        public override DateTimeOffset GetUtcNow() => Now;
    }

    public void Dispose()
    {
        if (Directory.Exists(root) && Path.GetDirectoryName(Path.GetFullPath(root)) == Path.TrimEndingDirectorySeparator(Path.GetFullPath(Path.GetTempPath())) &&
            Path.GetFileName(root).StartsWith("keytickets-storage-", StringComparison.Ordinal))
            Directory.Delete(root, recursive: true);
    }
}

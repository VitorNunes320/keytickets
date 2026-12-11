using System;
using System.IO;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;
using AppService.Services;
using CrossCutting.Security;
using Microsoft.AspNetCore.Http;
using Xunit;

namespace Tests;

public sealed class PasswordAndUploadSecurityTests
{
    [Fact]
    public void Legacy_passwords_still_validate_and_new_hashes_use_a_stronger_version()
    {
        var legacy = Convert.ToBase64String(Rfc2898DeriveBytes.Pbkdf2("correct-password", Encoding.ASCII.GetBytes("salt"), 10_000, HashAlgorithmName.SHA256, 32));
        Assert.True(SHA2.Verify("correct-password", "salt", legacy));
        Assert.False(SHA2.Verify("wrong-password", "salt", legacy));
        Assert.True(SHA2.NeedsRehash(legacy));
        var current = SHA2.GenerateHash("correct-password", "salt");
        Assert.StartsWith("pbkdf2-sha256$600000$", current);
        Assert.True(SHA2.Verify("correct-password", "salt", current));
        Assert.False(SHA2.Verify("wrong-password", "salt", current));
        Assert.False(SHA2.NeedsRehash(current));
    }

    [Theory]
    [InlineData("malicious.png", "<html><script>alert(1)</script></html>")]
    [InlineData("malicious.pdf", "<html>not a PDF</html>")]
    [InlineData("malicious.svg", "<svg onload='alert(1)'/>")]
    [InlineData("../private.txt", "path traversal")]
    [InlineData("..\\private.txt", "path traversal")]
    public async Task Upload_rejects_active_content_and_unsafe_names(string name, string content)
    {
        using var stream = new MemoryStream(Encoding.UTF8.GetBytes(content));
        var file = new FormFile(stream, 0, stream.Length, "files", name) { Headers = new HeaderDictionary(), ContentType = "image/png" };
        await Assert.ThrowsAsync<InvalidDataException>(() => AttachmentValidation.ValidateAsync(file));
    }

    [Fact]
    public async Task Upload_content_type_comes_from_validation_instead_of_client_metadata()
    {
        using var stream = new MemoryStream(Encoding.UTF8.GetBytes("plain text"));
        var file = new FormFile(stream, 0, stream.Length, "files", "notes.txt") { Headers = new HeaderDictionary(), ContentType = "text/html" };
        var result = await AttachmentValidation.ValidateAsync(file);
        Assert.Equal("text/plain", result.ContentType);
    }
}

using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;

namespace AppService.Services;

/// <summary>Five-minute signed download links served by this API.</summary>
public sealed class AttachmentLinks
{
    private readonly byte[] key;
    private readonly TimeProvider clock;
    public AttachmentLinks(IConfiguration configuration, TimeProvider clock)
    {
        var secret = configuration["Storage:SigningKey"];
        if (string.IsNullOrWhiteSpace(secret)) secret = configuration["Jwt:Key"];
        if (string.IsNullOrWhiteSpace(secret) || Encoding.UTF8.GetByteCount(secret) < 32)
            throw new InvalidOperationException("Configure a signing key with at least 32 bytes.");
        key = Encoding.UTF8.GetBytes(secret);
        this.clock = clock;
    }

    public string Create(Guid attachmentId)
    {
        var expires = clock.GetUtcNow().AddMinutes(5).ToUnixTimeSeconds();
        return $"/api/attachments/{attachmentId}/content?expires={expires.ToString(CultureInfo.InvariantCulture)}&signature={Convert.ToHexString(Sign(attachmentId, expires))}";
    }

    public bool Validate(Guid attachmentId, long expires, string? signature)
    {
        var now = clock.GetUtcNow().ToUnixTimeSeconds();
        if (expires <= now || expires > now + 300 || signature?.Length != 64) return false;
        try { return CryptographicOperations.FixedTimeEquals(Sign(attachmentId, expires), Convert.FromHexString(signature)); }
        catch (FormatException) { return false; }
    }

    private byte[] Sign(Guid id, long expires) => HMACSHA256.HashData(key,
        Encoding.UTF8.GetBytes($"attachments:v1:{id:N}:{expires.ToString(CultureInfo.InvariantCulture)}"));
}

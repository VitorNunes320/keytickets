using System.Security.Cryptography;
using System.Text;

namespace CrossCutting.Security;

public static class SHA2
{
    private const int Iterations = 600_000;
    private const string Prefix = "pbkdf2-sha256$600000$";

    public static string GenerateHash(string password, string salt) =>
        Prefix + Convert.ToBase64String(Derive(password, salt, Iterations));

    public static bool Verify(string password, string salt, string storedHash)
    {
        if (string.IsNullOrWhiteSpace(storedHash) || string.IsNullOrWhiteSpace(salt)) return false;
        var current = storedHash.StartsWith(Prefix, StringComparison.Ordinal);
        try
        {
            var expected = Convert.FromBase64String(current ? storedHash[Prefix.Length..] : storedHash);
            return CryptographicOperations.FixedTimeEquals(expected, Derive(password, salt, current ? Iterations : 10_000));
        }
        catch (FormatException) { return false; }
    }

    public static bool NeedsRehash(string storedHash) => !storedHash.StartsWith(Prefix, StringComparison.Ordinal);

    private static byte[] Derive(string password, string salt, int iterations) =>
        Rfc2898DeriveBytes.Pbkdf2(password, Encoding.ASCII.GetBytes(salt), iterations, HashAlgorithmName.SHA256, 32);
}

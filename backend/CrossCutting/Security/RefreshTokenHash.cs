using System.Security.Cryptography;
using System.Text;

namespace CrossCutting.Security;

public static class RefreshTokenHash
{
    public static string Compute(string token) => "sha256:" + Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}

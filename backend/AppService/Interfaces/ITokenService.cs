using Domain.Entities;
using System.Security.Claims;

namespace AppService.Interfaces
{
    public interface ITokenService
    {
        string GenerateAccessToken(Account account, IEnumerable<string> roles);
        string GenerateRefreshToken();
        ClaimsPrincipal? GetPrincipalFromExpiredToken(string token);
        int GetExpiresIn(string token);
    }
} 
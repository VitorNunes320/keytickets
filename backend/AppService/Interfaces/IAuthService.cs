using AppService.DTOs.Auth;
using CrossCutting.Results;

namespace AppService.Interfaces
{
    public interface IAuthService
    {
        Task<AppResult<LoginResult>> LoginAsync(string email, string password);
        Task<AppResult<LoginResult>> RefreshTokenAsync(string refreshToken);
        Task LogoutAsync(string refreshToken);
    }
} 
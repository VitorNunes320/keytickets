using AppService.DTOs.Auth;
using AppService.Interfaces;
using CrossCutting.Results;
using CrossCutting.Security;
using Domain.Entities;
using Domain.Enums;
using Microsoft.Extensions.Configuration;
using Repository.Interfaces;

namespace AppService.Services;

public class AuthService(IAccountRepository accounts, IRefreshTokenRepository refreshTokens,
    ITokenService tokens, IConfiguration configuration) : IAuthService
{
    public async Task<AppResult<LoginResult>> LoginAsync(string email, string password)
    {
        var account = await accounts.AuthenticateAsync(email.Trim(), password);
        if (account is null || account.Status != AccountStatus.Active)
            return AppResult<LoginResult>.Fail("Credenciais invalidas.");
        return await IssueAsync(account);
    }

    public async Task<AppResult<LoginResult>> RefreshTokenAsync(string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken) || refreshToken.Length > 256)
            return AppResult<LoginResult>.Fail("Sessao invalida.");
        var stored = await refreshTokens.GetByTokenAsync(refreshToken);
        if (stored?.Account is null || stored.Account.Status != AccountStatus.Active ||
            !await refreshTokens.TryRevokeAsync(stored.Id))
            return AppResult<LoginResult>.Fail("Sessao invalida.");
        return await IssueAsync(stored.Account);
    }

    public async Task LogoutAsync(string refreshToken)
    {
        if (string.IsNullOrWhiteSpace(refreshToken) || refreshToken.Length > 256) return;
        var stored = await refreshTokens.GetByTokenAsync(refreshToken);
        if (stored is not null) await refreshTokens.TryRevokeAsync(stored.Id);
    }

    private async Task<AppResult<LoginResult>> IssueAsync(Account account)
    {
        var roles = (await accounts.GetRolesAsync(account.Id)).Select(r => r.Name);
        var accessToken = tokens.GenerateAccessToken(account, roles);
        var rawRefresh = tokens.GenerateRefreshToken();
        await refreshTokens.CreateAsync(new RefreshToken
        {
            Token = RefreshTokenHash.Compute(rawRefresh),
            AccountId = account.Id,
            ExpiresAt = DateTime.UtcNow.AddDays(configuration.GetValue("Jwt:RefreshTokenExpirationDays", 7))
        });
        return AppResult<LoginResult>.Ok(new LoginResult(accessToken, rawRefresh,
            configuration.GetValue("Jwt:AccessTokenExpirationMinutes", 15) * 60));
    }
}

using AppService.DTOs.Auth;
using AppService.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace KeyTickets.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class AuthController(IAuthService auth, IConfiguration configuration, IWebHostEnvironment environment) : ControllerBase
{
    public const string RefreshCookie = "keytickets.refresh";

    [HttpPost("Login")]
    [EnableRateLimiting("login")]
    [RequestSizeLimit(8_192)]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        if (Request.Headers.ContainsKey("Origin") && !HasTrustedOrigin()) return StatusCode(403);
        var result = await auth.LoginAsync(request.Email, request.Password);
        if (result?.Success != true || result.Data is null)
            return Unauthorized(new { message = "Email ou senha invalidos." });
        return SetSession(result.Data);
    }

    [HttpPost("Refresh")]
    [EnableRateLimiting("session")]
    [RequestSizeLimit(8_192)]
    public async Task<IActionResult> Refresh()
    {
        if (!HasTrustedOrigin()) return StatusCode(403);
        var raw = Request.Cookies[RefreshCookie];
        if (string.IsNullOrWhiteSpace(raw)) return Unauthorized();
        var result = await auth.RefreshTokenAsync(raw);
        if (result?.Success != true || result.Data is null)
        {
            return Unauthorized();
        }
        return SetSession(result.Data);
    }

    [HttpPost("Logout")]
    [EnableRateLimiting("session")]
    public async Task<IActionResult> Logout()
    {
        if (!HasTrustedOrigin()) return StatusCode(403);
        var raw = Request.Cookies[RefreshCookie];
        if (!string.IsNullOrWhiteSpace(raw)) await auth.LogoutAsync(raw);
        Response.Cookies.Delete(RefreshCookie, CookieOptions());
        return NoContent();
    }

    private IActionResult SetSession(LoginResult result)
    {
        var options = CookieOptions();
        options.Expires = DateTimeOffset.UtcNow.AddDays(configuration.GetValue("Jwt:RefreshTokenExpirationDays", 7));
        Response.Cookies.Append(RefreshCookie, result.RefreshToken, options);
        return Ok(new { result.AccessToken, result.ExpiresIn });
    }

    private CookieOptions CookieOptions() => new()
    {
        HttpOnly = true,
        Secure = !environment.IsDevelopment(),
        SameSite = SameSiteMode.Strict,
        Path = "/api/Auth",
        IsEssential = true
    };

    private bool HasTrustedOrigin()
    {
        var origin = Request.Headers.Origin.ToString();
        var allowed = configuration.GetSection("CorsOrigins").Get<string[]>() ?? [];
        return !string.IsNullOrWhiteSpace(origin) && allowed.Contains(origin, StringComparer.OrdinalIgnoreCase);
    }
}

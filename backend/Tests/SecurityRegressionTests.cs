using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using AppService.Interfaces;
using AppService.Services;
using CrossCutting.Security;
using Data.Contexts;
using Domain.Entities;
using Domain.Enums;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Repository.Interfaces;
using Repository.Repositories;
using Xunit;

namespace Tests;

public sealed class SecurityApiFactory : WebApplicationFactory<Program>
{
    public const string Password = "Test-password-strong-123!";
    private readonly string database = Path.Combine(Path.GetTempPath(), $"keytickets-security-{Guid.NewGuid():N}.db");

    private readonly string uploads = Path.Combine(Path.GetTempPath(), $"keytickets-security-{Guid.NewGuid():N}-uploads");
    private readonly Dictionary<string, string?> savedEnvironment = new();
    public SecurityApiFactory()
    {
        // These settings are read before Build() by the minimal hosting entry point.
        var settings = new Dictionary<string, string>
        {
            ["Jwt__Key"] = "only-for-automated-tests-123456789012345678901234567890",
            ["Jwt__Issuer"] = "security-tests", ["Jwt__Audience"] = "security-tests",
            ["ConnectionStrings__Database"] = "Host=localhost;Database=not_used;Username=test;Password=test",
            ["Database__InitializeOnStartup"] = "false", ["CorsOrigins__0"] = "https://tickets.test",
            ["Storage__BasePath"] = uploads
        };
        foreach (var (key, value) in settings)
        {
            savedEnvironment[key] = Environment.GetEnvironmentVariable(key);
            Environment.SetEnvironmentVariable(key, value);
        }
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseContentRoot(Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../KeyTickets.Api")));
        builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:Database"] = "Host=localhost;Database=not_used;Username=test;Password=test",
            ["Database:InitializeOnStartup"] = "false",
            ["Jwt:Key"] = "only-for-automated-tests-123456789012345678901234567890",
            ["Jwt:Issuer"] = "security-tests",
            ["Jwt:Audience"] = "security-tests",
            ["CorsOrigins:0"] = "https://tickets.test"
        }));
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.AddDbContext<AppDbContext>(options => options.UseSqlite($"Data Source={database};Pooling=False"));

        });
    }

    public async Task SeedAsync()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        await db.Database.EnsureCreatedAsync();
        if (await db.Accounts.AnyAsync()) return;
        db.Accounts.AddRange(
            new Account { Id = 1, Name = "Admin", Email = "admin@test.invalid", Salt = "test-salt", Password = SHA2.GenerateHash(Password, "test-salt") },
            new Account { Id = 2, Name = "Customer", Email = "customer@test.invalid", Salt = "test-salt", Password = SHA2.GenerateHash(Password, "test-salt") });
        db.Roles.Add(new Role { Id = 1, Name = "admin" });
        db.AccountRoles.Add(new AccountRole { AccountId = 1, RoleId = 1 });
        db.Tickets.Add(new Ticket { Code = "TCK-ADMIN", Title = "Another user's ticket", Description = "Shared queue", CreatedByAccountId = 1 });
        await db.SaveChangesAsync();
    }

    public string AccessToken(int accountId, params string[] claimsRoles)
    {
        using var scope = Services.CreateScope();
        return scope.ServiceProvider.GetRequiredService<ITokenService>().GenerateAccessToken(
            new Account { Id = accountId, Name = "Test", Email = "test@test.invalid" }, claimsRoles);
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
        {
            foreach (var (key, value) in savedEnvironment) Environment.SetEnvironmentVariable(key, value);
            if (File.Exists(database)) File.Delete(database);
            // This test owns a uniquely named direct child of the temp directory.
            if (Directory.Exists(uploads) && Path.GetDirectoryName(Path.GetFullPath(uploads)) == Path.TrimEndingDirectorySeparator(Path.GetFullPath(Path.GetTempPath())) &&
                Path.GetFileName(uploads).StartsWith("keytickets-security-", StringComparison.Ordinal))
                Directory.Delete(uploads, recursive: true);
        }
    }
}

[Collection("API security environment")]
public sealed class SecurityRegressionTests : IAsyncLifetime
{
    private readonly SecurityApiFactory factory = new();
    private HttpClient client = null!;

    public async Task InitializeAsync()
    {
        client = factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://tickets.test"), HandleCookies = false });
        await factory.SeedAsync();
    }
    public Task DisposeAsync() { client.Dispose(); factory.Dispose(); return Task.CompletedTask; }

    [Theory]
    [InlineData("GET", "/api/Accounts")]
    [InlineData("GET", "/api/Accounts/1")]
    [InlineData("GET", "/api/Accounts/1/history")]
    [InlineData("PATCH", "/api/Accounts/2")]
    [InlineData("POST", "/api/Accounts")]
    public async Task Customer_cannot_administer_accounts_even_with_admin_claim(string method, string path)
    {
        // A stale/admin claim in an otherwise valid token must not grant a DB customer admin access.
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2, "admin"));
        var request = new HttpRequestMessage(new HttpMethod(method), path) { Content = JsonContent.Create(new { isAdmin = true }) };
        var response = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Ticket_queue_remains_shared_and_directory_excludes_privileges_and_email()
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        var tickets = await client.GetAsync("/api/Tickets");
        Assert.Equal(HttpStatusCode.OK, tickets.StatusCode);
        Assert.Contains("Another user's ticket", await tickets.Content.ReadAsStringAsync());
        var response = await client.GetAsync("/api/Accounts/assignable");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var json = await response.Content.ReadAsStringAsync();
        Assert.DoesNotContain("isAdmin", json);
        Assert.DoesNotContain("email", json);
        Assert.DoesNotContain("password", json);
    }

    [Fact]
    public async Task Disabled_account_is_rejected_even_with_previously_issued_jwt()
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            (await db.Accounts.FindAsync(2))!.Status = AccountStatus.Disabled;
            await db.SaveChangesAsync();
        }
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/Accounts/assignable")).StatusCode);
    }

    [Fact]
    public async Task Removing_admin_role_takes_effect_for_an_existing_access_token()
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(1, "admin"));
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync("/api/Accounts")).StatusCode);
        var update = await client.PatchAsJsonAsync("/api/Accounts/1", new { isAdmin = false });
        Assert.Equal(HttpStatusCode.OK, update.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("/api/Accounts")).StatusCode);
    }

    [Fact]
    public async Task Api_validates_ticket_input_and_does_not_accept_arbitrary_enum_values()
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        var response = await client.PostAsJsonAsync("/api/Tickets", new { title = "x", description = "short", priority = 999 });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Successful_login_upgrades_a_legacy_password_without_resetting_it()
    {
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var account = (await db.Accounts.FindAsync(2))!;
            account.Password = Convert.ToBase64String(Rfc2898DeriveBytes.Pbkdf2(SecurityApiFactory.Password,
                Encoding.ASCII.GetBytes(account.Salt), 10_000, HashAlgorithmName.SHA256, 32));
            await db.SaveChangesAsync();
        }
        await LoginAsync();
        using var check = factory.Services.CreateScope();
        var stored = await check.ServiceProvider.GetRequiredService<AppDbContext>().Accounts.FindAsync(2);
        Assert.False(SHA2.NeedsRehash(stored!.Password));
    }

    private async Task<(JsonElement Body, string Cookie)> LoginAsync()
    {
        client.DefaultRequestHeaders.Remove("Origin");
        client.DefaultRequestHeaders.Add("Origin", "https://tickets.test");
        var response = await client.PostAsJsonAsync("/api/Auth/Login", new { email = "customer@test.invalid", password = SecurityApiFactory.Password });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<JsonElement>(), response.Headers.GetValues("Set-Cookie").Single());
    }

    [Fact]
    public async Task Session_uses_secure_httponly_cookie_and_rejects_refresh_replay()
    {
        var (body, cookie) = await LoginAsync();
        Assert.False(body.TryGetProperty("refreshToken", out _));
        Assert.Contains("httponly", cookie.ToLowerInvariant());
        Assert.Contains("secure", cookie.ToLowerInvariant());
        Assert.Contains("samesite=strict", cookie.ToLowerInvariant());
        var pair = cookie.Split(';')[0];
        var raw = Uri.UnescapeDataString(pair[(pair.IndexOf('=') + 1)..]);
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var stored = await db.RefreshTokens.SingleAsync();
            Assert.NotEqual(raw, stored.Token);
            Assert.Equal(RefreshTokenHash.Compute(raw), stored.Token);
        }
        client.DefaultRequestHeaders.Add("Cookie", pair);
        var refresh = await client.PostAsync("/api/Auth/Refresh", null);
        Assert.Equal(HttpStatusCode.OK, refresh.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsync("/api/Auth/Refresh", null)).StatusCode);
    }

    [Fact]
    public async Task Refresh_and_logout_reject_untrusted_origins()
    {
        var (_, cookie) = await LoginAsync();
        client.DefaultRequestHeaders.Add("Cookie", cookie.Split(';')[0]);
        client.DefaultRequestHeaders.Remove("Origin");
        client.DefaultRequestHeaders.Add("Origin", "https://attacker.invalid");
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsync("/api/Auth/Refresh", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await client.PostAsync("/api/Auth/Logout", null)).StatusCode);
    }

    [Fact]
    public async Task Logout_revokes_refresh_token()
    {
        var (_, cookie) = await LoginAsync();
        client.DefaultRequestHeaders.Add("Cookie", cookie.Split(';')[0]);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsync("/api/Auth/Logout", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsync("/api/Auth/Refresh", null)).StatusCode);
    }

    [Fact]
    public async Task Login_failure_is_generic_and_rate_limit_is_enforced()
    {
        var statuses = new List<HttpStatusCode>();
        for (var i = 0; i < 11; i++)
        {
            var response = await client.PostAsJsonAsync("/api/Auth/Login", new { email = "missing@test.invalid", password = "incorrect" });
            statuses.Add(response.StatusCode);
            Assert.DoesNotContain("Exception", await response.Content.ReadAsStringAsync());
        }
        Assert.Equal(10, statuses.Count(status => status == HttpStatusCode.Unauthorized));
        Assert.Equal(HttpStatusCode.TooManyRequests, statuses[^1]);
    }

    [Fact]
    public async Task Private_uploads_are_not_served_anonymously()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/uploads/private.txt")).StatusCode);
    }

    [Fact]
    public async Task Attachment_upload_download_and_delete_work_without_external_services()
    {
        Guid ticketId;
        using (var scope = factory.Services.CreateScope())
            ticketId = await scope.ServiceProvider.GetRequiredService<AppDbContext>().Tickets.Select(t => t.Id).SingleAsync();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        using var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(Encoding.UTF8.GetBytes("private local attachment"));
        file.Headers.ContentType = new MediaTypeHeaderValue("text/html");
        form.Add(file, "files", "notes.txt");
        var upload = await client.PostAsync($"/api/Tickets/{ticketId}/attachments", form);
        Assert.Equal(HttpStatusCode.Created, upload.StatusCode);
        var list = await upload.Content.ReadFromJsonAsync<JsonElement>();
        var id = list[0].GetProperty("id").GetGuid();
        var url = list[0].GetProperty("url").GetString()!;
        Assert.StartsWith($"/api/attachments/{id}/content?", url);

        // Browser images/PDF previews use a signed link, without exposing bearer tokens in URLs.
        client.DefaultRequestHeaders.Authorization = null;
        var download = await client.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, download.StatusCode);
        Assert.Equal("text/plain", download.Content.Headers.ContentType!.MediaType);
        Assert.Equal("private local attachment", await download.Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(url.Split('?')[0])).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(url.Replace("signature=", "signature=0"))).StatusCode);

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/Tickets/{ticketId}/attachments/{id}")).StatusCode);
        client.DefaultRequestHeaders.Authorization = null;
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync(url)).StatusCode);
    }

    [Fact]
    public async Task Refresh_token_cannot_be_consumed_twice()
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var token = new RefreshToken { AccountId = 2, Token = RefreshTokenHash.Compute("raw"), ExpiresAt = DateTime.UtcNow.AddDays(1) };
        db.RefreshTokens.Add(token);
        await db.SaveChangesAsync();
        var repo = new RefreshTokenRepository(db);
        Assert.True(await repo.TryRevokeAsync(token.Id));
        Assert.False(await repo.TryRevokeAsync(token.Id));
    }
}

[CollectionDefinition("API security environment", DisableParallelization = true)]
public sealed class SecurityEnvironmentCollection { }

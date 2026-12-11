using System;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Data.Contexts;
using Domain.Entities;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Tests;

[Collection("API security environment")]
public sealed class SecurityHardeningTests : IAsyncLifetime
{
    private readonly SecurityApiFactory factory = new();
    private HttpClient client = null!;

    public async Task InitializeAsync()
    {
        client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = new Uri("https://tickets.test"),
            HandleCookies = false
        });
        await factory.SeedAsync();
    }

    public Task DisposeAsync()
    {
        client.Dispose();
        factory.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task Customer_cannot_soft_delete_tickets_returns_403()
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        var response = await client.DeleteAsync("/api/Tickets/TCK-ADMIN");
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Customer_cannot_update_ticket_category_returns_403()
    {
        Guid categoryId;
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var cat = new TicketCategory { Name = "Security", Description = "SecOps" };
            db.TicketCategories.Add(cat);
            await db.SaveChangesAsync();
            categoryId = cat.Id;
        }

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        var response = await client.PutAsJsonAsync($"/api/TicketCategories/{categoryId}", new { name = "Tampered", description = "Hacked" });
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Account_creation_rejects_passwords_shorter_than_8_characters()
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(1, "admin"));
        var response = await client.PostAsJsonAsync("/api/Accounts", new
        {
            name = "Weak User",
            email = "weak@test.invalid",
            password = "123",
            isAdmin = false
        });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Pagination_and_take_parameters_are_safely_clamped()
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));

        var tickets = await client.GetAsync("/api/Tickets?page=-5&pageSize=999999");
        Assert.Equal(HttpStatusCode.OK, tickets.StatusCode);
        using var doc = JsonDocument.Parse(await tickets.Content.ReadAsStringAsync());
        Assert.Equal(1, doc.RootElement.GetProperty("page").GetInt32());
        Assert.True(doc.RootElement.GetProperty("pageSize").GetInt32() <= 100);

        var assigned = await client.GetAsync("/api/Tickets/assigned/my?take=999999");
        Assert.Equal(HttpStatusCode.OK, assigned.StatusCode);
    }

    [Fact]
    public async Task Api_responses_include_owasp_security_headers()
    {
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        var response = await client.GetAsync("/api/Tickets");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("no-referrer", response.Headers.GetValues("Referrer-Policy").Single());
        Assert.Equal("DENY", response.Headers.GetValues("X-Frame-Options").Single());
        Assert.Contains("camera=()", response.Headers.GetValues("Permissions-Policy").Single());
        Assert.Contains("no-store", response.Headers.CacheControl!.ToString());
    }

    [Fact]
    public async Task Attachment_download_sets_strict_sandbox_csp_header()
    {
        Guid ticketId;
        using (var scope = factory.Services.CreateScope())
            ticketId = await scope.ServiceProvider.GetRequiredService<AppDbContext>().Tickets.Select(t => t.Id).SingleAsync();

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(2));
        using var form = new MultipartFormDataContent();
        var file = new ByteArrayContent(Encoding.UTF8.GetBytes("safe plain text"));
        file.Headers.ContentType = new MediaTypeHeaderValue("text/plain");
        form.Add(file, "files", "readme.txt");

        var upload = await client.PostAsync($"/api/Tickets/{ticketId}/attachments", form);
        Assert.Equal(HttpStatusCode.Created, upload.StatusCode);
        var list = await upload.Content.ReadFromJsonAsync<JsonElement>();
        var url = list[0].GetProperty("url").GetString()!;

        client.DefaultRequestHeaders.Authorization = null;
        var download = await client.GetAsync(url);
        Assert.Equal(HttpStatusCode.OK, download.StatusCode);
        Assert.Equal("default-src 'none'; sandbox", download.Headers.GetValues("Content-Security-Policy").Single());
    }
}

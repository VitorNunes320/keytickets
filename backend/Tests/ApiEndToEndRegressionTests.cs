using System;
using System.Collections.Generic;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using System.Threading.Tasks;
using Data.Contexts;
using Domain.Entities;
using Domain.Enums;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace Tests;

[Collection("API security environment")]
public sealed class ApiEndToEndRegressionTests : IAsyncLifetime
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
    public async Task Swagger_document_generates_successfully_with_200_ok()
    {
        using var devFactory = factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Development");
            builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Swagger:Enabled"] = "true"
            }));
        });
        using var devClient = devFactory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://tickets.test") });

        var response = await devClient.GetAsync("/swagger/v1/swagger.json");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        Assert.Equal("KeyTickets API", doc.RootElement.GetProperty("info").GetProperty("title").GetString());
        Assert.True(doc.RootElement.GetProperty("paths").TryGetProperty("/api/Tickets", out _));
        Assert.True(doc.RootElement.GetProperty("paths").TryGetProperty("/api/Auth/Login", out _));
    }

    [Fact]
    public async Task TicketHistory_search_matches_ticket_code()
    {
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
            var ticket = await Microsoft.EntityFrameworkCore.EntityFrameworkQueryableExtensions.FirstAsync(db.Tickets);
            db.TicketHistories.Add(new TicketHistory
            {
                TicketId = ticket.Id,
                Action = TicketHistoryAction.StatusChanged,
                Description = "Status altered to InProgress",
                CreatedByAccountId = 1
            });
            await db.SaveChangesAsync();
        }

        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", factory.AccessToken(1, "admin"));
        var response = await client.GetAsync("/api/TicketHistory?search=TCK-ADMIN&page=1&pageSize=20");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var json = await response.Content.ReadAsStringAsync();
        Assert.Contains("Status altered to InProgress", json);
    }
}

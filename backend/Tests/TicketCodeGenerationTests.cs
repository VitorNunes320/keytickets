using System.Threading.Tasks;
using Xunit;
using AppService.Services;
using Moq;
using Repository.Interfaces;
using System;
using Domain.Entities;
using Domain.Enums;

namespace Tests;

public class TicketCodeGenerationTests
{
    [Fact]
    public async Task Generates_Unique_Code_Format()
    {
        var ticketRepo = new Mock<ITicketRepository>();
        ticketRepo.Setup(r => r.ExistsWithCodeAsync(It.IsAny<string>())).ReturnsAsync(false);
        var catRepo = new Mock<ITicketCategoryRepository>();
        var histRepo = new Mock<ITicketHistoryRepository>();
        var service = new TicketService(ticketRepo.Object, catRepo.Object, histRepo.Object);

        var privateMethod = typeof(TicketService).GetMethod("GenerateUniqueCodeAsync", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance);
        Assert.NotNull(privateMethod);
        var codeTask = (Task<string>)privateMethod!.Invoke(service, null)!;
        var code = await codeTask;
        Assert.Matches("^TCK-[A-Z0-9]{5}$", code);
    }
}

using AppService.DTOs.Common;
using AppService.DTOs.Tickets;
using CrossCutting.Results;

namespace AppService.Interfaces
{
    public interface ITicketHistoryService
    {
        Task<AppResult<PagedResult<HistoryItemDto>>> ListAsync(HistoryListRequest request);
    }
}

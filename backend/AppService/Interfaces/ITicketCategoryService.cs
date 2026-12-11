using System.Collections.Generic;
using System.Threading.Tasks;
using AppService.DTOs.Tickets;
using CrossCutting.Results;

namespace AppService.Interfaces
{
    public interface ITicketCategoryService
    {
        Task<AppResult<IEnumerable<TicketCategoryResponse>>> GetActiveAsync();
        Task<AppResult<TicketCategoryResponse>> CreateAsync(CreateTicketCategoryRequest request);
        Task<AppResult<TicketCategoryResponse>> UpdateAsync(Guid id, UpdateTicketCategoryRequest request);
        Task<AppResult<bool>> DeactivateAsync(Guid id);
        Task<AppResult<CategorySearchResult>> SearchAsync(string? search, int page, int pageSize);
    }
}

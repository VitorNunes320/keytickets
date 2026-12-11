using Domain.Entities;
using System;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace Repository.Interfaces
{
    public interface ITicketCategoryRepository
    {
        Task<TicketCategory> CreateAsync(TicketCategory category);
        Task<TicketCategory?> GetByIdAsync(Guid id);
        Task<IEnumerable<TicketCategory>> GetAllActiveAsync();
        Task<TicketCategory> UpdateAsync(TicketCategory category);
        Task<bool> DeactivateAsync(Guid id);
        Task<(IEnumerable<TicketCategory> Items, int Total)> SearchAsync(string? search, int page, int pageSize);
    }
}

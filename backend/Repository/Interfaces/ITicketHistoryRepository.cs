using Domain.Entities;
using Domain.Enums;

namespace Repository.Interfaces
{
    public interface ITicketHistoryRepository
    {
        Task AddAsync(TicketHistory entity, CancellationToken ct = default);
        Task AddRangeAsync(IEnumerable<TicketHistory> entities, CancellationToken ct = default);
        Task<(IEnumerable<TicketHistory> Items, int Total)> ListAsync(
            int page,
            int pageSize,
            string? search,
            TicketHistoryAction? action,
            Guid? ticketId,
            DateTime? from,
            DateTime? to,
            CancellationToken ct = default);
        Task SaveChangesAsync(CancellationToken ct = default);
        /// <summary>
        /// Returns most recent ticket history entries created by a given account.
        /// </summary>
        Task<IReadOnlyList<TicketHistory>> ListByAccountAsync(int accountId, int limit, CancellationToken ct = default);

        /// <summary>
        /// Returns paged ticket history entries created by a given account.
        /// </summary>
    Task<(IEnumerable<TicketHistory> Items, int Total)> ListByAccountPagedAsync(int accountId, int page, int pageSize, TicketHistoryAction? action = null, DateTime? from = null, DateTime? to = null, CancellationToken ct = default);
    }
}

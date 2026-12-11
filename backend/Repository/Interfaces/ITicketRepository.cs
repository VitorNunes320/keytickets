using Domain.Entities;
using Domain.Enums;
using System;
using System.Threading.Tasks;
using System.Collections.Generic;

namespace Repository.Interfaces
{
    public interface ITicketRepository
    {
        Task<Ticket> CreateAsync(Ticket ticket);
        Task<Ticket?> GetByIdAsync(Guid id);
        Task<Ticket?> GetByCodeAsync(string code);
        Task<IEnumerable<Ticket>> GetRecentAsync(int take = 20);

        Task<(IEnumerable<Ticket> Items, int Total)> ListAsync(
            string? search,
            TicketStatus? status,
            TicketPriority? priority,
            int? assignedToAccountId,
            string? assignedToEmail,
            int page,
            int pageSize);

        Task<Ticket?> UpdateStatusAsync(Guid id, TicketStatus status);
        Task<int> SaveChangesAsync();
        Task<Ticket?> SoftDeleteAsync(Guid id);
        Task<bool> ExistsWithCodeAsync(string code);

        /// <summary>
        /// Returns aggregated data for dashboard: counts per status/priority, recent tickets, and last 7 days series.
        /// </summary>
        Task<(DashboardCounts counts, List<Ticket> recent, List<(DateTime Date, int Count)> last7Days)> GetDashboardSummaryAsync(int recentTake = 5);
    Task<List<Ticket>> GetAssignedToAsync(int accountId, int take = 5);
    }

    public record DashboardCounts(int Total, int Open, int InProgress, int Resolved, int Closed, int Low, int Medium, int High, int Urgent);
}

using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Repository.Interfaces;
using Data.Contexts;
using System;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Linq;
using Domain.Enums;

namespace Repository.Repositories
{
    public class TicketRepository : ITicketRepository
    {
        private readonly AppDbContext _db;
        public TicketRepository(AppDbContext db) { _db = db; }

        public async Task<Ticket> CreateAsync(Ticket ticket)
        {
            _db.Tickets.Add(ticket);
            await _db.SaveChangesAsync();
            return ticket;
        }

        public Task<Ticket?> GetByIdAsync(Guid id)
        {
            return _db.Tickets
                .Include(t => t.Category)
                .Include(t => t.CreatedByAccount)
                .Include(t => t.AssignedToAccount)
                .FirstOrDefaultAsync(t => t.Id == id && t.DeletedAt == null);
        }

        public async Task<Ticket?> GetByCodeAsync(string code)
        {
            if (string.IsNullOrWhiteSpace(code)) return null;
            code = code.Trim();
            var provider = _db.Database.ProviderName ?? string.Empty;
            var tickets = _db.Tickets
                .Include(t => t.Category)
                .Include(t => t.CreatedByAccount)
                .Include(t => t.AssignedToAccount)
                .Where(t => t.DeletedAt == null);

            // Npgsql supports ILike for case-insensitive index usage
#if NET8_0_OR_GREATER
            if (provider.Contains("Npgsql", StringComparison.OrdinalIgnoreCase))
            {
                return await tickets.FirstOrDefaultAsync(t => t.Code.ToLower() == code.ToLower());
            }
#endif
            var lower = code.ToLowerInvariant();
            // Force client evaluation for consistent behavior across providers (InMemory vs relational)
            return tickets
                .AsEnumerable()
                .FirstOrDefault(t => t.Code != null && t.Code.Equals(code, StringComparison.OrdinalIgnoreCase));
        }

        public async Task<IEnumerable<Ticket>> GetRecentAsync(int take = 20)
        {
            return await _db.Tickets
                .OrderByDescending(t => t.CreatedAt)
                .Take(Math.Clamp(take, 1, 100))
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<(IEnumerable<Ticket> Items, int Total)> ListAsync(
            string? search,
            TicketStatus? status,
            TicketPriority? priority,
            int? assignedToAccountId,
            string? assignedToEmail,
            int page,
            int pageSize)
        {
            page = Math.Clamp(page, 1, 100_000);
            if (pageSize < 1) pageSize = 1;
            if (pageSize > 100) pageSize = 100;

            IQueryable<Ticket> query = _db.Tickets
                .Include(t => t.Category)
                .Include(t => t.CreatedByAccount)
                .Include(t => t.AssignedToAccount)
                .Where(t => t.DeletedAt == null);

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                query = query.Where(t => t.Title.ToLower().Contains(s) || t.Description.ToLower().Contains(s) || t.Code.ToLower().Contains(s));
            }
            if (status.HasValue)
                query = query.Where(t => t.Status == status.Value);
            if (priority.HasValue)
                query = query.Where(t => t.Priority == priority.Value);
            if (assignedToAccountId.HasValue)
                query = query.Where(t => t.AssignedToAccountId == assignedToAccountId.Value);
            if (!string.IsNullOrWhiteSpace(assignedToEmail))
            {
                var email = assignedToEmail.Trim().ToLower();
                query = query.Where(t => t.AssignedToAccount != null && t.AssignedToAccount.Email.ToLower() == email);
            }

            var total = await query.CountAsync();
            var items = await query
                .OrderByDescending(t => t.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .AsNoTracking()
                .ToListAsync();

            return (items, total);
        }

        public async Task<Ticket?> UpdateStatusAsync(Guid id, TicketStatus status)
        {
            var ticket = await _db.Tickets.FirstOrDefaultAsync(t => t.Id == id && t.DeletedAt == null);
            if (ticket == null) return null;
            ticket.Status = status;
            ticket.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return ticket;
        }

        public Task<int> SaveChangesAsync() => _db.SaveChangesAsync();

        public async Task<Ticket?> SoftDeleteAsync(Guid id)
        {
            var ticket = await _db.Tickets.FirstOrDefaultAsync(t => t.Id == id && t.DeletedAt == null);
            if (ticket == null) return null;
            ticket.DeletedAt = DateTime.UtcNow;
            ticket.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            return ticket;
        }

        public Task<bool> ExistsWithCodeAsync(string code)
        {
            return _db.Tickets.AnyAsync(t => t.Code == code);
        }

        public async Task<(DashboardCounts counts, List<Ticket> recent, List<(DateTime Date, int Count)> last7Days)> GetDashboardSummaryAsync(int recentTake = 5)
        {
            var baseQuery = _db.Tickets.Where(t => t.DeletedAt == null);

            // Counts by status & priority in minimal queries
            var statusGroups = await baseQuery
                .GroupBy(t => t.Status)
                .Select(g => new { Status = g.Key, Count = g.Count() })
                .ToListAsync();
            var priorityGroups = await baseQuery
                .GroupBy(t => t.Priority)
                .Select(g => new { Priority = g.Key, Count = g.Count() })
                .ToListAsync();

            int open = statusGroups.FirstOrDefault(x => x.Status == Domain.Enums.TicketStatus.Open)?.Count ?? 0;
            int inProgress = statusGroups.FirstOrDefault(x => x.Status == Domain.Enums.TicketStatus.InProgress)?.Count ?? 0;
            int resolved = statusGroups.FirstOrDefault(x => x.Status == Domain.Enums.TicketStatus.Resolved)?.Count ?? 0;
            int closed = statusGroups.FirstOrDefault(x => x.Status == Domain.Enums.TicketStatus.Closed)?.Count ?? 0;
            int total = open + inProgress + resolved + closed;

            int low = priorityGroups.FirstOrDefault(x => x.Priority == Domain.Enums.TicketPriority.Low)?.Count ?? 0;
            int medium = priorityGroups.FirstOrDefault(x => x.Priority == Domain.Enums.TicketPriority.Medium)?.Count ?? 0;
            int high = priorityGroups.FirstOrDefault(x => x.Priority == Domain.Enums.TicketPriority.High)?.Count ?? 0;
            int urgent = priorityGroups.FirstOrDefault(x => x.Priority == Domain.Enums.TicketPriority.Urgent)?.Count ?? 0;

            var counts = new DashboardCounts(total, open, inProgress, resolved, closed, low, medium, high, urgent);

            var recent = await baseQuery
                .OrderByDescending(t => t.CreatedAt)
                .Take(recentTake)
                .Include(t => t.Category)
                .ToListAsync();

            // Last 7 days series (including today) - counts per day
            DateTime today = DateTime.UtcNow.Date;
            DateTime from = today.AddDays(-6); // 7 days window
            var rangeTickets = await baseQuery
                .Where(t => t.CreatedAt >= from)
                .Select(t => t.CreatedAt)
                .ToListAsync();
            var dict = rangeTickets
                .GroupBy(d => d.Date)
                .ToDictionary(g => g.Key, g => g.Count());
            var last7 = new List<(DateTime Date, int Count)>();
            for (int i = 0; i < 7; i++)
            {
                var day = from.AddDays(i);
                dict.TryGetValue(day, out var c);
                last7.Add((day, c));
            }

            return (counts, recent, last7);
        }

        public async Task<List<Ticket>> GetAssignedToAsync(int accountId, int take = 5)
        {
            return await _db.Tickets
                .Where(t => t.DeletedAt == null && t.AssignedToAccountId == accountId)
                .OrderByDescending(t => t.UpdatedAt ?? t.CreatedAt)
                .Take(Math.Clamp(take, 1, 100))
                .AsNoTracking()
                .ToListAsync();
        }
    }
}

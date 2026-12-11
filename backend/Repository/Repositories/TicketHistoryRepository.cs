using Data.Contexts;
using Domain.Entities;
using Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Repository.Interfaces;

namespace Repository.Repositories
{
    public class TicketHistoryRepository : ITicketHistoryRepository
    {
        private readonly AppDbContext _ctx;
        public TicketHistoryRepository(AppDbContext ctx)
        {
            _ctx = ctx;
        }

        public async Task AddAsync(TicketHistory entity, CancellationToken ct = default)
        {
            await _ctx.TicketHistories.AddAsync(entity, ct);
        }

        public async Task AddRangeAsync(IEnumerable<TicketHistory> entities, CancellationToken ct = default)
        {
            await _ctx.TicketHistories.AddRangeAsync(entities, ct);
        }

        public async Task<(IEnumerable<TicketHistory> Items, int Total)> ListAsync(
            int page,
            int pageSize,
            string? search,
            TicketHistoryAction? action,
            Guid? ticketId,
            DateTime? from,
            DateTime? to,
            CancellationToken ct = default)
        {
            var query = _ctx.TicketHistories
                .Include(h => h.CreatedByAccount)
                .Include(h => h.Ticket)
                .AsQueryable();

            if (ticketId.HasValue)
                query = query.Where(h => h.TicketId == ticketId.Value);
            if (action.HasValue)
                query = query.Where(h => h.Action == action.Value);
            if (from.HasValue)
                query = query.Where(h => h.CreatedAt >= from.Value);
            if (to.HasValue)
                query = query.Where(h => h.CreatedAt <= to.Value);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim().ToLower();
                query = query.Where(h =>
                    h.Description.ToLower().Contains(term) ||
                    (h.Ticket != null && (h.Ticket.Code.ToLower().Contains(term) || h.Ticket.Title.ToLower().Contains(term))) ||
                    (h.CreatedByAccount != null && h.CreatedByAccount.Name.ToLower().Contains(term)));
            }

            var total = await query.CountAsync(ct);

            page = Math.Clamp(page, 1, 100_000);
            pageSize = Math.Clamp(pageSize, 1, 100);
            var skip = (page - 1) * pageSize;
            var items = await query
                .OrderByDescending(h => h.CreatedAt)
                .Skip(skip)
                .Take(pageSize)
                .ToListAsync(ct);

            return (items, total);
        }

        public Task SaveChangesAsync(CancellationToken ct = default) => _ctx.SaveChangesAsync(ct);

        public async Task<IReadOnlyList<TicketHistory>> ListByAccountAsync(int accountId, int limit, CancellationToken ct = default)
        {
            limit = Math.Clamp(limit, 1, 200);
            return await _ctx.TicketHistories
                .Include(h => h.Ticket)
                .Where(h => h.CreatedByAccountId == accountId)
                .OrderByDescending(h => h.CreatedAt)
                .Take(limit)
                .ToListAsync(ct);
        }

        public async Task<(IEnumerable<TicketHistory> Items, int Total)> ListByAccountPagedAsync(int accountId, int page, int pageSize, TicketHistoryAction? action = null, DateTime? from = null, DateTime? to = null, CancellationToken ct = default)
        {
            page = Math.Clamp(page, 1, 100_000);
            if (pageSize <= 0) pageSize = 10;
            if (pageSize > 100) pageSize = 100;
            var query = _ctx.TicketHistories
                .Include(h => h.Ticket)
                .Where(h => h.CreatedByAccountId == accountId);
            if (action.HasValue) query = query.Where(h => h.Action == action.Value);
            if (from.HasValue) query = query.Where(h => h.CreatedAt >= from.Value);
            if (to.HasValue) query = query.Where(h => h.CreatedAt <= to.Value);
            var total = await query.CountAsync(ct);
            var items = await query
                .OrderByDescending(h => h.CreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync(ct);
            return (items, total);
        }
    }
}

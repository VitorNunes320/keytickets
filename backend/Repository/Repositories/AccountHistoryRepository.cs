using Data.Contexts;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Repository.Interfaces;

namespace Repository.Repositories
{
    public class AccountHistoryRepository : IAccountHistoryRepository
    {
        private readonly AppDbContext _ctx;
        public AccountHistoryRepository(AppDbContext ctx) { _ctx = ctx; }

        public async Task AddAsync(AccountHistory entity, CancellationToken ct = default)
            => await _ctx.AccountHistories.AddAsync(entity, ct);

        public async Task AddRangeAsync(IEnumerable<AccountHistory> entities, CancellationToken ct = default)
            => await _ctx.AccountHistories.AddRangeAsync(entities, ct);

        public async Task<IEnumerable<AccountHistory>> ListByAccountAsync(int accountId, int take, CancellationToken ct = default)
        {
            if (take <= 0 || take > 200) take = 50;
            return await _ctx.AccountHistories
                .Include(a => a.PerformedByAccount)
                .Where(h => h.AccountId == accountId)
                .OrderByDescending(h => h.CreatedAt)
                .Take(take)
                .ToListAsync(ct);
        }

        public Task SaveChangesAsync(CancellationToken ct = default) => _ctx.SaveChangesAsync(ct);
    }
}

using Domain.Entities;

namespace Repository.Interfaces
{
    public interface IAccountHistoryRepository
    {
        Task AddAsync(AccountHistory entity, CancellationToken ct = default);
        Task AddRangeAsync(IEnumerable<AccountHistory> entities, CancellationToken ct = default);
        Task<IEnumerable<AccountHistory>> ListByAccountAsync(int accountId, int take, CancellationToken ct = default);
        Task SaveChangesAsync(CancellationToken ct = default);
    }
}

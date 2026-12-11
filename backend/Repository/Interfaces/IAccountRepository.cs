using Domain.Entities;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Repository.Interfaces
{
    public interface IAccountRepository : IRepositoryBase<Account>
    {
        Task<bool> GetByEmailAsync(string email);
        Task<bool> RemoveRoleAsync(int accountId, string roleName);
        Task<bool> AssignRoleAsync(int accountId, int roleId);
        Task<IEnumerable<Role>> GetRolesAsync(int accountId);
        Task<Account> AuthenticateAsync(string email, string password);
        Task<Account?> UpdatePasswordAsync(string email, string password, string newPassword);
        Task<Account?> GetAccountDetailsAsync(int accountId);
        Task<int> GetUsersCountAsync();
        Task<(IReadOnlyList<Account> items, int total)> GetPagedAsync(
            int page,
            int limit,
            string? filter = null,
            string? status = null,
            string? role = null);

		Task<(int TotalUsers, int ActiveUsers, int AdminUsers, int NewUsersThisMonth)> GetStatsAsync();
    }
} 
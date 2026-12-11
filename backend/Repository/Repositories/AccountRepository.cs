using CrossCutting.Security;
using Data.Contexts;
using Domain.Entities;
using Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Repository.Interfaces;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Repository.Repositories
{
    public class AccountRepository : RepositoryBase<Account>, IAccountRepository
    {
        public AccountRepository(AppDbContext context) : base(context) { }

        public async Task<bool> GetByEmailAsync(string email)
        {
            return await _dbSet.AnyAsync(a => a.Email.ToLower() == email.Trim().ToLower());
        }

        /// <summary>
        /// Authenticate user
        /// </summary>
        /// <param name="email">User email</param>
        /// <param name="password">User password</param>
        /// <returns>Authenticated user</returns>
        public async Task<Account?> AuthenticateAsync(string email, string password)
        {
            var account = await _dbSet
                .Include(a => a.AccountRoles).ThenInclude(ar => ar.Role)
                .FirstOrDefaultAsync(a => a.Email.ToLower() == email.Trim().ToLower() && a.Status == AccountStatus.Active);

            if (account == null)
            {
                _ = SHA2.GenerateHash(password, "invalid-account-salt");
                return null;
            }
            if (!SHA2.Verify(password, account.Salt, account.Password)) return null;
            if (SHA2.NeedsRehash(account.Password))
            {
                account.Password = SHA2.GenerateHash(password, account.Salt);
                await _context.SaveChangesAsync();
            }
            return account;
        }

        /// <summary>
        /// Assign role to user
        /// </summary>
        /// <param name="accountId">User id</param>
        /// <param name="roleId">Role id</param>
        /// <returns>No content</returns>
        public async Task<bool> RemoveRoleAsync(int accountId, string roleName)
        {
            var roles = await _context.AccountRoles.Where(ar => ar.AccountId == accountId && ar.Role.Name == roleName).ToListAsync();
            _context.AccountRoles.RemoveRange(roles);
            await _context.SaveChangesAsync();
            return roles.Count > 0;
        }

        public async Task<bool> AssignRoleAsync(int accountId, int roleId)
        {
            var account = await _dbSet.FindAsync(accountId);
            var role = await _context.Roles.FindAsync(roleId);
            if (account == null || role == null) return false;
            if (await _context.AccountRoles.AnyAsync(ar => ar.AccountId == accountId && ar.RoleId == roleId))
                return false;
            _context.AccountRoles.Add(new AccountRole { AccountId = accountId, RoleId = roleId });
            await _context.SaveChangesAsync();
            return true;
        }

        /// <summary>
        /// Get user roles
        /// </summary>
        /// <param name="accountId">User id</param>
        /// <returns>User roles</returns>
        public async Task<IEnumerable<Role>> GetRolesAsync(int accountId)
        {
            return await _context.AccountRoles
                .Where(ar => ar.AccountId == accountId)
                .Select(ar => ar.Role)
                .ToListAsync();
        }

        /// <summary>
        /// Update user password
        /// </summary>
        /// <param name="email">User email</param>
        /// <param name="password">Current password</param>
        /// <param name="newPassword">New password</param>
        /// <returns>No content</returns>
        public async Task<Account?> UpdatePasswordAsync(string email, string password, string newPassword)
        {
            var account = await _dbSet.FirstOrDefaultAsync(a => a.Email.ToLower() == email.Trim().ToLower());
            if (account == null) return null;

            var salt = account.Salt;
            if (!SHA2.Verify(password, salt, account.Password)) return null;

            var newHashedPassword = SHA2.GenerateHash(newPassword, salt);
            account.Password = newHashedPassword;
            
            await _context.SaveChangesAsync();
            return account;
        }

        /// <summary>
        /// Get account details
        /// </summary>
        /// <param name="accountId">Account id</param>
        /// <returns>Account details</returns>
        public async Task<Account?> GetAccountDetailsAsync(int accountId)
        {
            return await _dbSet.Where(a => a.Id == accountId)
                .Select(a => new Account {
                    Id = a.Id,
                    Name = a.Name,
                    Email = a.Email,
                    Status = a.Status,
                    CreatedAt = a.CreatedAt,
                })
                .FirstOrDefaultAsync();
        }

        /// <summary>
        /// Get the count of users
        /// </summary>
        /// <returns>The count of users</returns>
        public async Task<int> GetUsersCountAsync()
        {
            return await _dbSet.Where(a => a.Status == AccountStatus.Active).CountAsync();
        }

		public async Task<(IReadOnlyList<Account> items, int total)> GetPagedAsync(
            int page,
            int limit,
            string? filter = null,
            string? status = null,
            string? role = null)
        {
            page = Math.Clamp(page, 1, 100_000);
            limit = Math.Clamp(limit, 1, 100);
			var query = _dbSet.AsNoTracking()
				.Include(a => a.AccountRoles)
				.ThenInclude(ar => ar.Role)
				.AsQueryable();
            if (!string.IsNullOrWhiteSpace(filter))
            {
                var f = filter.Trim();
                var normalizedFilter = f.ToLower();
                query = query.Where(a => (a.Name + " " + a.Email).ToLower().Contains(normalizedFilter));
            }
            if (!string.IsNullOrWhiteSpace(status) && status != "all")
            {
                var statusFilter = status.ToLower();
                if (statusFilter == "active")
                {
                    query = query.Where(a => a.Status == Domain.Enums.AccountStatus.Active);
                }
                else if (statusFilter == "inactive" || statusFilter == "disabled")
                {
                    query = query.Where(a => a.Status == Domain.Enums.AccountStatus.Disabled);
                }
                else if (statusFilter == "deleted")
                {
                    query = query.Where(a => a.Status == Domain.Enums.AccountStatus.Deleted);
                }
            }
            if (!string.IsNullOrWhiteSpace(role) && role != "all")
            {
                var roleFilter = role.ToLower();
                if (roleFilter == "staff" || roleFilter == "admin")
                {
                    // Filtrar por usuários que têm a role "admin"
                    query = query.Where(a => a.AccountRoles.Any(ar => ar.Role.Name == "admin"));
                }
                else if (roleFilter == "customer" || roleFilter == "cliente")
                {
                    // Filtrar por usuários que NÃO têm a role "admin" (ou seja, são clientes)
                    query = query.Where(a => !a.AccountRoles.Any(ar => ar.Role.Name == "admin"));
                }
            }
            var total = await query.CountAsync();
			var items = await query
                .OrderByDescending(a => a.CreatedAt)
                .Skip((page - 1) * limit)
                .Take(limit)
                .ToListAsync();
            return (items, total);
        }

		public async Task<(int TotalUsers, int ActiveUsers, int AdminUsers, int NewUsersThisMonth)> GetStatsAsync()
		{
			var now = DateTime.UtcNow;
			var thisMonth = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
			var total = await _dbSet.CountAsync();
			var active = await _dbSet.CountAsync(a => a.Status == AccountStatus.Active);
			var adminRoleIdQuery = _context.Roles.Where(r => r.Name.ToLower() == "admin").Select(r => r.Id);
			var adminUsers = await _context.AccountRoles.Where(ar => adminRoleIdQuery.Contains(ar.RoleId)).Select(ar => ar.AccountId).Distinct().CountAsync();
			var newThisMonth = await _dbSet.CountAsync(a => a.CreatedAt >= thisMonth);
			return (total, active, adminUsers, newThisMonth);
		}
    }
} 
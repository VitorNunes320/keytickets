using Data.Contexts;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Repository.Interfaces;
using System.Linq;
using System.Threading.Tasks;

namespace Repository.Repositories
{
    public class RoleRepository : RepositoryBase<Role>, IRoleRepository
    {
        public RoleRepository(AppDbContext context) : base(context) { }

        public async Task<List<Role>> GetRolesAsync(List<int> roles)
        {
            return await _dbSet.Where(r => roles.Contains(r.Id)).ToListAsync();
        }
    }
}

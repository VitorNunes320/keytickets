using Domain.Entities;

namespace Repository.Interfaces
{
    public interface IRoleRepository: IRepositoryBase<Role>
    {
        Task<List<Role>> GetRolesAsync(List<int> roles);
    }
}

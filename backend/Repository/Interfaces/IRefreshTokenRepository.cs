using Domain.Entities;
using System.Threading.Tasks;

namespace Repository.Interfaces
{
    public interface IRefreshTokenRepository: IRepositoryBase<RefreshToken>
    {
        Task<RefreshToken> GetByTokenAsync(string token);
        Task<bool> TryRevokeAsync(int id);
        Task RevokeAsync(RefreshToken token);
        Task InvalidateAllAsync(int accountId);
    }
} 
using Data.Contexts;
using CrossCutting.Security;
using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Repository.Interfaces;
using System.Linq;
using System.Threading.Tasks;

namespace Repository.Repositories
{
    public class RefreshTokenRepository : RepositoryBase<RefreshToken>, IRefreshTokenRepository
    {
        private readonly AppDbContext _context;
        public RefreshTokenRepository(AppDbContext context) : base(context)
        {
            _context = context;
        }

        public async Task<RefreshToken> GetByTokenAsync(string token)
        {
            var hash = RefreshTokenHash.Compute(token);
            return await _context.RefreshTokens.Include(rt => rt.Account)
                .FirstOrDefaultAsync(rt => rt.Token == hash && rt.RevokedAt == null && rt.ExpiresAt > System.DateTime.UtcNow);
        }

        public async Task<bool> TryRevokeAsync(int id)
        {
            var now = System.DateTime.UtcNow;
            return await _context.RefreshTokens
                .Where(rt => rt.Id == id && rt.RevokedAt == null && rt.ExpiresAt > now)
                .ExecuteUpdateAsync(setters => setters.SetProperty(rt => rt.RevokedAt, now)) == 1;
        }

        public async Task RevokeAsync(RefreshToken token)
        {
            token.RevokedAt = System.DateTime.UtcNow;
            _context.RefreshTokens.Update(token);
            await _context.SaveChangesAsync();
        }

        public async Task InvalidateAllAsync(int accountId)
        {
            var tokens = await _context.RefreshTokens.Where(rt => rt.AccountId == accountId && rt.RevokedAt == null).ToListAsync();
            foreach (var token in tokens)
            {
                token.RevokedAt = System.DateTime.UtcNow;
            }
            _context.RefreshTokens.UpdateRange(tokens);
            await _context.SaveChangesAsync();
        }
    }
} 
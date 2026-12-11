using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Repository.Interfaces;
using Data.Contexts;
using System;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Linq;

namespace Repository.Repositories
{
    public class TicketCategoryRepository : ITicketCategoryRepository
    {
        private readonly AppDbContext _db;
        public TicketCategoryRepository(AppDbContext db) { _db = db; }

        public async Task<TicketCategory> CreateAsync(TicketCategory category)
        {
            _db.TicketCategories.Add(category);
            await _db.SaveChangesAsync();
            return category;
        }

        public Task<TicketCategory?> GetByIdAsync(Guid id)
        {
            return _db.TicketCategories.FirstOrDefaultAsync(c => c.Id == id);
        }

        public async Task<IEnumerable<TicketCategory>> GetAllActiveAsync()
        {
            return await _db.TicketCategories
                .Where(c => c.Active)
                .OrderBy(c => c.Name)
                .AsNoTracking()
                .ToListAsync();
        }

        public async Task<TicketCategory> UpdateAsync(TicketCategory category)
        {
            _db.TicketCategories.Update(category);
            await _db.SaveChangesAsync();
            return category;
        }

        public async Task<bool> DeactivateAsync(Guid id)
        {
            var entity = await _db.TicketCategories.FirstOrDefaultAsync(c => c.Id == id);
            if (entity == null) return false;
            if (!entity.Active) return true;
            entity.Active = false;
            await _db.SaveChangesAsync();
            return true;
        }

        public async Task<(IEnumerable<TicketCategory> Items, int Total)> SearchAsync(string? search, int page, int pageSize)
        {
            page = Math.Clamp(page, 1, 100_000);
            pageSize = Math.Clamp(pageSize, 1, 50);
            var query = _db.TicketCategories.AsNoTracking().Where(c => c.Active);
            if (!string.IsNullOrWhiteSpace(search))
            {
                var term = search.Trim();
                query = query.Where(c => EF.Functions.ILike(c.Name, $"%{term}%"));
            }
            var total = await query.CountAsync();
            var items = await query
                .OrderBy(c => c.Name)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();
            return (items, total);
        }
    }
}

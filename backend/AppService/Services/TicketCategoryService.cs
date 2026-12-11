using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AppService.DTOs.Tickets;
using AppService.Interfaces;
using CrossCutting.Results;
using Repository.Interfaces;
using Domain.Entities;

namespace AppService.Services
{
    /// <summary>
    /// Service layer for ticket category operations (CRUD + search/pagination).
    /// </summary>
    public class TicketCategoryService : ITicketCategoryService
    {
        private readonly ITicketCategoryRepository _repo;
        /// <summary>
        /// DI constructor.
        /// </summary>
        /// <param name="repo">Category repository.</param>
        public TicketCategoryService(ITicketCategoryRepository repo)
        {
            _repo = repo;
        }
        /// <summary>
        /// Returns all active categories ordered by name.
        /// </summary>
        public async Task<AppResult<IEnumerable<TicketCategoryResponse>>> GetActiveAsync()
        {
            var cats = await _repo.GetAllActiveAsync();
            var mapped = cats.Select(c => new TicketCategoryResponse
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                Active = c.Active
            });
            return AppResult<IEnumerable<TicketCategoryResponse>>.Ok(mapped);
        }

        /// <summary>
        /// Creates a new category.
        /// </summary>
        public async Task<AppResult<TicketCategoryResponse>> CreateAsync(CreateTicketCategoryRequest request)
        {
            var entity = new TicketCategory
            {
                Name = request.Name.Trim(),
                Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
                Active = true
            };
            entity = await _repo.CreateAsync(entity);
            return AppResult<TicketCategoryResponse>.Ok(new TicketCategoryResponse
            {
                Id = entity.Id,
                Name = entity.Name,
                Description = entity.Description,
                Active = entity.Active
            });
        }

        /// <summary>
        /// Updates an existing category by id.
        /// </summary>
        public async Task<AppResult<TicketCategoryResponse>> UpdateAsync(Guid id, UpdateTicketCategoryRequest request)
        {
            var existing = await _repo.GetByIdAsync(id);
            if (existing == null) return AppResult<TicketCategoryResponse>.Fail("Category not found");
            existing.Name = request.Name.Trim();
            existing.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
            existing.Active = request.Active;
            await _repo.UpdateAsync(existing);
            return AppResult<TicketCategoryResponse>.Ok(new TicketCategoryResponse
            {
                Id = existing.Id,
                Name = existing.Name,
                Description = existing.Description,
                Active = existing.Active
            });
        }

        /// <summary>
        /// Soft-deactivates a category.
        /// </summary>
        public async Task<AppResult<bool>> DeactivateAsync(Guid id)
        {
            var ok = await _repo.DeactivateAsync(id);
            if (!ok) return AppResult<bool>.Fail("Category not found");
            return AppResult<bool>.Ok(true);
        }

        /// <summary>
        /// Performs a paginated search over active categories.
        /// </summary>
        /// <param name="search">Optional search text (name contains).</param>
        /// <param name="page">1-based page index.</param>
        /// <param name="pageSize">Page size (max enforced elsewhere).</param>
        public async Task<AppResult<CategorySearchResult>> SearchAsync(string? search, int page, int pageSize)
        {
            var (items, total) = await _repo.SearchAsync(search, page, pageSize);
            var mapped = items.Select(c => new TicketCategoryResponse
            {
                Id = c.Id,
                Name = c.Name,
                Description = c.Description,
                Active = c.Active
            });
            return AppResult<CategorySearchResult>.Ok(new CategorySearchResult
            {
                Items = mapped.ToList(),
                Page = page,
                PageSize = pageSize,
                Total = total
            });
        }
    }
}

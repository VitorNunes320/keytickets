using System;
using System.Threading.Tasks;
using AppService.DTOs.Tickets;
using AppService.Interfaces;
using CrossCutting.Results;
using Domain.Entities;
using Repository.Interfaces;
using Domain.Enums;
using AppService.DTOs.Common;

namespace AppService.Services
{
    /// <summary>
    /// Service implementation for ticket operations.
    /// </summary>
    public class TicketService : ITicketService
    {
        private readonly ITicketRepository _ticketRepository;
        private readonly ITicketCategoryRepository _categoryRepository;
    private readonly ITicketHistoryRepository _historyRepository;
    private readonly IAccountRepository? _accountRepository; // optional for name validation
    private readonly ITicketAttachmentService? _attachmentService; // optional (feature flag)

        /// <summary>
        /// ctor
        /// </summary>
        public TicketService(ITicketRepository ticketRepository,
                             ITicketCategoryRepository categoryRepository,
                             ITicketHistoryRepository historyRepository,
                             IAccountRepository? accountRepository = null,
                             ITicketAttachmentService? attachmentService = null)
        {
            _ticketRepository = ticketRepository;
            _categoryRepository = categoryRepository;
            _historyRepository = historyRepository;
            _accountRepository = accountRepository;
            _attachmentService = attachmentService;
        }

        /// <inheritdoc />
        public async Task<AppResult<TicketResponse>> CreateAsync(CreateTicketRequest request, string userId)
        {
            if(!int.TryParse(userId, out var accountId))
            {
                return AppResult<TicketResponse>.Fail("Invalid user id");
            }

            TicketCategory? category = null;
            if (request.CategoryId.HasValue)
            {
                category = await _categoryRepository.GetByIdAsync(request.CategoryId.Value);
                if (category == null)
                {
                    return AppResult<TicketResponse>.Fail("Category not found");
                }
            }

            var ticket = new Ticket
            {
                Title = request.Title,
                Description = request.Description,
                Priority = request.Priority,
                CategoryId = request.CategoryId,
                CreatedByAccountId = accountId,
                Status = TicketStatus.Open
            };

            // Generate unique code (TCK-XXXXX) up to 6 attempts
            ticket.Code = await GenerateUniqueCodeAsync();

            var beforeStatus = ticket.Status;
            ticket = await _ticketRepository.CreateAsync(ticket);

            // Histórico: Created
            var history = new TicketHistory
            {
                TicketId = ticket.Id,
                Action = TicketHistoryAction.Created,
                Description = $"Ticket criado: '{ticket.Title}'",
                CreatedByAccountId = accountId,
                CreatedAt = DateTime.UtcNow
            };
            await _historyRepository.AddAsync(history);
            await _historyRepository.SaveChangesAsync();

            var response = new TicketResponse
            {
                Id = ticket.Id,
                Code = ticket.Code,
                Title = ticket.Title,
                Description = ticket.Description,
                Priority = ticket.Priority,
                Status = ticket.Status,
                CategoryId = ticket.CategoryId,
                CategoryName = category?.Name,
                CreatedAt = ticket.CreatedAt,
                UpdatedAt = ticket.UpdatedAt,
                CreatedByName = ticket.CreatedByAccount?.Name,
                AssignedToName = ticket.AssignedToAccount?.Name,
                Attachments = new List<TicketAttachmentResponse>() // none at creation time
            };

            return AppResult<TicketResponse>.Ok(response);
        }

        /// <inheritdoc />
        public async Task<AppResult<PagedResult<TicketListItem>>> ListAsync(TicketListRequest request)
        {
            var (items, total) = await _ticketRepository.ListAsync(
                request.Search,
                request.Status,
                request.Priority,
                request.AssignedToAccountId,
                request.AssignedToEmail,
                request.Page,
                request.PageSize);

            var list = items.Select(t => new TicketListItem
            {
                Id = t.Id,
                Code = t.Code,
                Title = t.Title,
                Status = t.Status,
                Priority = t.Priority,
                CreatedAt = t.CreatedAt,
                UpdatedAt = t.UpdatedAt,
                CategoryName = t.Category?.Name,
                CreatedByName = t.CreatedByAccount != null ? t.CreatedByAccount.Name : null
                , AssignedToName = t.AssignedToAccount != null ? t.AssignedToAccount.Name : null
            }).ToList();

            var paged = new PagedResult<TicketListItem>(list, total, request.Page, request.PageSize);
            return AppResult<PagedResult<TicketListItem>>.Ok(paged);
        }

        /// <inheritdoc />
        public async Task<AppResult<TicketResponse>> GetByIdAsync(Guid id)
        {
            var ticket = await _ticketRepository.GetByIdAsync(id);
            if (ticket == null) return AppResult<TicketResponse>.Fail("Not found");
            var response = new TicketResponse
            {
                Id = ticket.Id,
                Code = ticket.Code,
                Title = ticket.Title,
                Description = ticket.Description,
                Priority = ticket.Priority,
                Status = ticket.Status,
                CategoryId = ticket.CategoryId,
                CategoryName = ticket.Category?.Name,
                CreatedAt = ticket.CreatedAt,
                UpdatedAt = ticket.UpdatedAt,
                CreatedByName = ticket.CreatedByAccount?.Name,
                AssignedToName = ticket.AssignedToAccount?.Name
            };
            if (_attachmentService != null)
            {
                response.Attachments = (await _attachmentService.ListAsync(ticket.Id)).ToList();
            }
            return AppResult<TicketResponse>.Ok(response);
        }

        /// <inheritdoc />
        public async Task<AppResult<TicketResponse>> GetByCodeAsync(string code)
        {
            if (string.IsNullOrWhiteSpace(code)) return AppResult<TicketResponse>.Fail("Not found");
            var ticket = await _ticketRepository.GetByCodeAsync(code);
            if (ticket == null) return AppResult<TicketResponse>.Fail("Not found");
            var response = new TicketResponse
            {
                Id = ticket.Id,
                Code = ticket.Code,
                Title = ticket.Title,
                Description = ticket.Description,
                Priority = ticket.Priority,
                Status = ticket.Status,
                CategoryId = ticket.CategoryId,
                CategoryName = ticket.Category?.Name,
                CreatedAt = ticket.CreatedAt,
                UpdatedAt = ticket.UpdatedAt,
                CreatedByName = ticket.CreatedByAccount?.Name,
                AssignedToName = ticket.AssignedToAccount?.Name
            };
            if (_attachmentService != null)
            {
                response.Attachments = (await _attachmentService.ListAsync(ticket.Id)).ToList();
            }
            return AppResult<TicketResponse>.Ok(response);
        }

        /// <inheritdoc />
        public async Task<AppResult<TicketResponse>> GetByIdentifierAsync(string identifier)
        {
            if (string.IsNullOrWhiteSpace(identifier)) return AppResult<TicketResponse>.Fail("Not found");
            identifier = identifier.Trim();
            // Simple pattern check for code: TCK- followed by 5 alphanumerics
            if (System.Text.RegularExpressions.Regex.IsMatch(identifier, "^TCK-[A-Z0-9]{5}$", System.Text.RegularExpressions.RegexOptions.IgnoreCase))
            {
                return await GetByCodeAsync(identifier);
            }
            if (Guid.TryParse(identifier, out var guid))
            {
                return await GetByIdAsync(guid);
            }
            return AppResult<TicketResponse>.Fail("Not found");
        }

        /// <inheritdoc />
        public async Task<AppResult<TicketResponse>> UpdateStatusAsync(Guid id, UpdateTicketStatusRequest request, string performedByUserId)
        {
            var existing = await _ticketRepository.GetByIdAsync(id);
            if (existing == null) return AppResult<TicketResponse>.Fail("Not found");
            var oldStatus = existing.Status;

            var updated = await _ticketRepository.UpdateStatusAsync(id, request.Status);
            if (updated == null) return AppResult<TicketResponse>.Fail("Not found");

            if (oldStatus != updated.Status)
            {
                var history = new TicketHistory
                {
                    TicketId = updated.Id,
                    Action = TicketHistoryAction.StatusChanged,
                    OldValue = oldStatus.ToString(),
                    NewValue = updated.Status.ToString(),
                    Description = $"Status alterado de '{oldStatus}' para '{updated.Status}'",
                    CreatedByAccountId = int.Parse(performedByUserId),
                    CreatedAt = DateTime.UtcNow
                };
                await _historyRepository.AddAsync(history);
                await _historyRepository.SaveChangesAsync();
            }
            var response = new TicketResponse
            {
                Id = updated.Id,
                Code = updated.Code,
                Title = updated.Title,
                Description = updated.Description,
                Priority = updated.Priority,
                Status = updated.Status,
                CategoryId = updated.CategoryId,
                CategoryName = updated.Category?.Name,
                CreatedAt = updated.CreatedAt,
                UpdatedAt = updated.UpdatedAt,
                CreatedByName = updated.CreatedByAccount?.Name,
                AssignedToName = updated.AssignedToAccount?.Name
            };
            if (_attachmentService != null)
            {
                response.Attachments = (await _attachmentService.ListAsync(updated.Id)).ToList();
            }
            return AppResult<TicketResponse>.Ok(response);
        }

        /// <inheritdoc />
        public async Task<AppResult<TicketResponse>> AssignAsync(Guid id, int? assignedToAccountId, string performedByUserId)
        {
            var ticket = await _ticketRepository.GetByIdAsync(id);
            if (ticket == null) return AppResult<TicketResponse>.Fail("Not found");

            var oldAssignee = ticket.AssignedToAccountId;
            if (!int.TryParse(performedByUserId, out var performerId)) performerId = ticket.CreatedByAccountId;

            // Validate account if provided
            string? newAssigneeName = null;
            if (assignedToAccountId.HasValue && _accountRepository != null)
            {
                var acc = await _accountRepository.GetByIdAsync(assignedToAccountId.Value);
                if (acc == null) return AppResult<TicketResponse>.Fail("Account not found");
                newAssigneeName = acc.Name;
            }

            ticket.AssignedToAccountId = assignedToAccountId;
            ticket.UpdatedAt = DateTime.UtcNow;
            // Persist using context directly (repository lacks method; using tracking entity)
            // _ticketRepository could expose SaveChanges but we'll rely on history repo SaveChanges after add.

            // Create history entry
            var history = new TicketHistory
            {
                TicketId = ticket.Id,
                Action = TicketHistoryAction.Assigned,
                OldValue = oldAssignee?.ToString(),
                NewValue = assignedToAccountId?.ToString(),
                Description = assignedToAccountId.HasValue ? $"Ticket atribuído para {newAssigneeName ?? (assignedToAccountId.ToString())}" : "Atribuição removida",
                CreatedByAccountId = performerId,
                CreatedAt = DateTime.UtcNow
            };
            await _historyRepository.AddAsync(history);
            await _historyRepository.SaveChangesAsync();

            var response = new TicketResponse
            {
                Id = ticket.Id,
                Code = ticket.Code,
                Title = ticket.Title,
                Description = ticket.Description,
                Priority = ticket.Priority,
                Status = ticket.Status,
                CategoryId = ticket.CategoryId,
                CategoryName = ticket.Category?.Name,
                CreatedAt = ticket.CreatedAt,
                UpdatedAt = ticket.UpdatedAt,
                CreatedByName = ticket.CreatedByAccount?.Name,
                AssignedToName = ticket.AssignedToAccount?.Name
            };
            if (_attachmentService != null)
            {
                response.Attachments = (await _attachmentService.ListAsync(ticket.Id)).ToList();
            }
            return AppResult<TicketResponse>.Ok(response);
        }

        /// <inheritdoc />
        public async Task<AppResult<TicketResponse>> UpdateAsync(Guid id, UpdateTicketRequest request, string performedByUserId)
        {
            var ticket = await _ticketRepository.GetByIdAsync(id);
            if (ticket == null) return AppResult<TicketResponse>.Fail("Not found");

            if (!int.TryParse(performedByUserId, out var actorId)) actorId = ticket.CreatedByAccountId;

            var changes = new List<TicketHistory>();
            var now = DateTime.UtcNow;
            bool anyChange = false;

            if (request.Title != null && request.Title != ticket.Title)
            {
                changes.Add(new TicketHistory
                {
                    TicketId = ticket.Id,
                    Action = TicketHistoryAction.Updated,
                    OldValue = ticket.Title,
                    NewValue = request.Title,
                    Description = $"Título alterado",
                    CreatedByAccountId = actorId,
                    CreatedAt = now
                });
                ticket.Title = request.Title;
                anyChange = true;
            }
            if (request.Description != null && request.Description != ticket.Description)
            {
                changes.Add(new TicketHistory
                {
                    TicketId = ticket.Id,
                    Action = TicketHistoryAction.Updated,
                    Description = "Descrição alterada",
                    CreatedByAccountId = actorId,
                    CreatedAt = now
                });
                ticket.Description = request.Description;
                anyChange = true;
            }
            if (request.Priority.HasValue && request.Priority.Value != ticket.Priority)
            {
                changes.Add(new TicketHistory
                {
                    TicketId = ticket.Id,
                    Action = TicketHistoryAction.PriorityChanged,
                    OldValue = ticket.Priority.ToString(),
                    NewValue = request.Priority.Value.ToString(),
                    Description = $"Prioridade alterada de '{ticket.Priority}' para '{request.Priority.Value}'",
                    CreatedByAccountId = actorId,
                    CreatedAt = now
                });
                ticket.Priority = request.Priority.Value;
                anyChange = true;
            }
            if (request.CategoryId.HasValue && request.CategoryId != ticket.CategoryId)
            {
                var oldCategory = ticket.CategoryId;
                ticket.CategoryId = request.CategoryId;
                changes.Add(new TicketHistory
                {
                    TicketId = ticket.Id,
                    Action = TicketHistoryAction.CategoryChanged,
                    OldValue = oldCategory?.ToString(),
                    NewValue = request.CategoryId?.ToString(),
                    Description = "Categoria alterada",
                    CreatedByAccountId = actorId,
                    CreatedAt = now
                });
                anyChange = true;
            }

            if (!anyChange)
            {
                return await GetByIdAsync(id); // retorna estado atual sem erro
            }

            ticket.UpdatedAt = now;
            await _ticketRepository.SaveChangesAsync();
            foreach (var h in changes)
            {
                await _historyRepository.AddAsync(h);
            }
            await _historyRepository.SaveChangesAsync();

            return await GetByIdAsync(id);
        }

        /// <inheritdoc />
        public async Task<AppResult<bool>> SoftDeleteAsync(Guid id, string performedByUserId)
        {
            var ticket = await _ticketRepository.SoftDeleteAsync(id);
            if (ticket == null) return AppResult<bool>.Fail("Not found");
            if (!int.TryParse(performedByUserId, out var actorId)) actorId = ticket.CreatedByAccountId;
            var history = new TicketHistory
            {
                TicketId = ticket.Id,
                Action = TicketHistoryAction.Deleted,
                Description = "Ticket removido",
                CreatedByAccountId = actorId,
                CreatedAt = DateTime.UtcNow
            };
            await _historyRepository.AddAsync(history);
            await _historyRepository.SaveChangesAsync();
            return AppResult<bool>.Ok(true);
        }

        /// <inheritdoc />
        public async Task<AppResult<TicketDashboardSummary>> GetDashboardAsync()
        {
            var (counts, recent, last7) = await _ticketRepository.GetDashboardSummaryAsync(5);
            var dto = new TicketDashboardSummary
            {
                Total = counts.Total,
                Open = counts.Open,
                InProgress = counts.InProgress,
                Resolved = counts.Resolved,
                Closed = counts.Closed,
                Low = counts.Low,
                Medium = counts.Medium,
                High = counts.High,
                Urgent = counts.Urgent,
                Recent = recent.Select(r => new RecentTicketItem
                {
                    Id = r.Id,
                    Code = r.Code ?? string.Empty,
                    Title = r.Title,
                    Status = r.Status.ToString(),
                    Priority = r.Priority.ToString(),
                    CreatedAt = r.CreatedAt
                }).ToList(),
                Last7Days = last7.Select(d => new DailyCountItem { Date = d.Date.ToString("yyyy-MM-dd"), Count = d.Count }).ToList(),
                Assigned = new List<RecentTicketItem>() // will be filled below if repository supports
            };
            // At this layer we don't have the calling user; keep assigned list empty.
            return AppResult<TicketDashboardSummary>.Ok(dto);
        }

        /// <inheritdoc />
        public async Task<List<RecentTicketItem>> ListAssignedToAsync(int accountId, int take = 5)
        {
            if (take < 1) take = 1; if (take > 20) take = 20;
            var list = await _ticketRepository.GetAssignedToAsync(accountId, take);
            return list.Select(r => new RecentTicketItem
            {
                Id = r.Id,
                Code = r.Code ?? string.Empty,
                Title = r.Title,
                Status = r.Status.ToString(),
                Priority = r.Priority.ToString(),
                CreatedAt = r.CreatedAt
            }).ToList();
        }
        private static readonly char[] _codeChars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".ToCharArray();

        private async Task<string> GenerateUniqueCodeAsync()
        {
            const string prefix = "TCK-";
            var rnd = new Random();
            for (int attempt = 0; attempt < 6; attempt++)
            {
                var suffixChars = new char[5];
                for (int i = 0; i < suffixChars.Length; i++)
                {
                    suffixChars[i] = _codeChars[rnd.Next(_codeChars.Length)];
                }
                var code = prefix + new string(suffixChars);
                bool exists = await _ticketRepository.ExistsWithCodeAsync(code);
                if (!exists) return code;
            }
            // Last resort use GUID fragment to avoid collision
            return $"TCK-{Guid.NewGuid().ToString("N")[..5].ToUpper()}";
        }
    }
}

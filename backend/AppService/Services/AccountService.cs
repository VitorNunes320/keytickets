using AppService.DTOs.Accounts;
using Domain.Entities;
using AppService.DTOs.Common;
using AppService.Interfaces;
using CrossCutting.Results;
using Repository.Interfaces;

namespace AppService.Services
{
    /// <summary>
    /// Service for account (user) related operations.
    /// </summary>
    public class AccountService : IAccountService
    {
        private readonly IAccountRepository _accountRepository;
    private readonly IRoleRepository? _roleRepository; // specialized role repository
    private readonly ITicketHistoryRepository _ticketHistoryRepository;

        private static readonly Dictionary<string, string> StatusTranslations = new(StringComparer.OrdinalIgnoreCase)
        {
            ["Open"] = "Aberto",
            ["InProgress"] = "Em andamento",
            ["Progress"] = "Em andamento", // fallback alias if used
            ["Resolved"] = "Resolvido",
            ["Closed"] = "Fechado",
            ["Reopened"] = "Reaberto"
        };

        private static readonly Dictionary<string, string> PriorityTranslations = new(StringComparer.OrdinalIgnoreCase)
        {
            ["Low"] = "Baixa",
            ["Medium"] = "Média",
            ["High"] = "Alta",
            ["Urgent"] = "Urgente"
        };

        private static string TranslateStatus(string? status)
            => string.IsNullOrWhiteSpace(status) ? status ?? string.Empty : (StatusTranslations.TryGetValue(status, out var t) ? t : status);

        private static string TranslatePriority(string? priority)
            => string.IsNullOrWhiteSpace(priority) ? priority ?? string.Empty : (PriorityTranslations.TryGetValue(priority, out var t) ? t : priority);

        private static string LocalizeDescription(string? description)
        {
            if (string.IsNullOrWhiteSpace(description)) return description ?? string.Empty;
            var result = description;
            // Replace pattern "Status alterado de 'X' para 'Y'" translating X and Y if present
            // We'll search for quoted tokens and translate individually if they match status/priority dictionaries
            result = System.Text.RegularExpressions.Regex.Replace(result, "'([^']+)'", m =>
            {
                var token = m.Groups[1].Value;
                if (StatusTranslations.TryGetValue(token, out var st)) return "'" + st + "'";
                if (PriorityTranslations.TryGetValue(token, out var pr)) return "'" + pr + "'";
                return m.Value; // unchanged
            });
            return result;
        }

        /// <summary>ctor</summary>
        /// <param name="accountRepository">Account repository</param>
        /// <param name="roleRepository">Optional role repository (for admin role handling)</param>
        /// <param name="ticketHistoryRepository">Ticket history repository</param>
        public AccountService(IAccountRepository accountRepository, ITicketHistoryRepository ticketHistoryRepository, IRoleRepository? roleRepository = null)
        {
            _accountRepository = accountRepository;
            _ticketHistoryRepository = ticketHistoryRepository;
            _roleRepository = roleRepository;
        }

        /// <inheritdoc />
        public async Task<AppResult<PagedResult<AccountListItem>>> ListAsync(AccountListRequest request)
        {
            var page = request.Page <= 0 ? 1 : request.Page;
            var pageSize = request.PageSize <= 0 ? 20 : request.PageSize;

            var (items, total) = await _accountRepository.GetPagedAsync(
                page,
                pageSize,
                request.Search,
                request.Status,
                request.Role);

            var list = items.Select(a => new AccountListItem
            {
                Id = a.Id,
                Name = a.Name,
                Email = a.Email,
                Status = a.Status,
                IsAdmin = a.AccountRoles.Any(ar => ar.Role != null && ar.Role.Name.ToLower() == "admin"),
                CreatedAt = a.CreatedAt
            }).ToList();

            var paged = new PagedResult<AccountListItem>(list, total, page, pageSize);
            return AppResult<PagedResult<AccountListItem>>.Ok(paged);
        }

    /// <inheritdoc />
    public async Task<AppResult<AccountDetailResponse>> CreateAsync(CreateAccountRequest request)
        {
            if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password) || string.IsNullOrWhiteSpace(request.Name))
                return AppResult<AccountDetailResponse>.Fail("Nome, email e senha são obrigatórios");
            if (request.Password.Length < 8)
                return AppResult<AccountDetailResponse>.Fail("A senha deve conter pelo menos 8 caracteres");
            // simplistic duplicate check
            var exists = await _accountRepository.GetByEmailAsync(request.Email);
            if (exists) return AppResult<AccountDetailResponse>.Fail("Email já cadastrado");

            // create salt & hash
            var salt = Convert.ToBase64String(System.Security.Cryptography.RandomNumberGenerator.GetBytes(16));
            var hash = CrossCutting.Security.SHA2.GenerateHash(request.Password, salt);
            var account = new Domain.Entities.Account
            {
                Name = request.Name.Trim(),
                Email = request.Email.Trim(),
                Salt = salt,
                Password = hash,
                Status = Domain.Enums.AccountStatus.Active,
                CreatedAt = DateTime.UtcNow
            };
            account = await _accountRepository.CreateAsync(account);

            if (request.IsAdmin && _roleRepository != null)
            {
                var roles = await _roleRepository.GetAllAsync();
                var adminRole = roles.FirstOrDefault(r => r != null && r.Name.ToLower() == "admin");
                if (adminRole != null)
                {
                    await _accountRepository.AssignRoleAsync(account.Id, adminRole.Id);
                }
            }

            var dto = new AccountDetailResponse
            {
                Id = account.Id,
                Name = account.Name,
                Email = account.Email,
                Status = account.Status.ToString(),
                IsAdmin = request.IsAdmin,
                CreatedAt = account.CreatedAt
            };
            return AppResult<AccountDetailResponse>.Ok(dto);
        }

        /// <inheritdoc />
        public async Task<AppResult<AccountDetailResponse>> GetAsync(int id)
        {
            var acc = await _accountRepository.GetAccountDetailsAsync(id);
            if (acc == null) return AppResult<AccountDetailResponse>.Fail("Não encontrado");
            var roles = await _accountRepository.GetRolesAsync(id);
            // Preview das últimas 10 ações
            var history = await GetRecentHistoryAsync(id, 10);
            var dto = new AccountDetailResponse
            {
                Id = acc.Id,
                Name = acc.Name!,
                Email = acc.Email!,
                Status = acc.Status.ToString(),
                IsAdmin = roles.Any(r => r.Name.ToLower() == "admin"),
                CreatedAt = acc.CreatedAt,
                History = history
            };
            return AppResult<AccountDetailResponse>.Ok(dto);
        }

        private async Task<List<AccountHistoryItem>> GetRecentHistoryAsync(int accountId, int limit)
        {
            if (limit <= 0) limit = 20;
            var items = await _ticketHistoryRepository.ListByAccountAsync(accountId, limit);
            return items.Select(h => new AccountHistoryItem
            {
                TicketId = h.TicketId,
                TicketCode = h.Ticket?.Code,
                TicketTitle = h.Ticket?.Title,
                TicketStatus = TranslateStatus(h.Ticket?.Status.ToString()),
                TicketPriority = TranslatePriority(h.Ticket?.Priority.ToString()),
                Action = h.Action.ToString(),
                ActionLabel = TranslateAction(h.Action),
                Description = LocalizeDescription(h.Description),
                CreatedAt = h.CreatedAt
            }).ToList();
        }

        private static string TranslateAction(Domain.Enums.TicketHistoryAction action) => action switch
        {
            Domain.Enums.TicketHistoryAction.Created => "Criado",
            Domain.Enums.TicketHistoryAction.StatusChanged => "Status alterado",
            Domain.Enums.TicketHistoryAction.PriorityChanged => "Prioridade alterada",
            Domain.Enums.TicketHistoryAction.Assigned => "Atribuído",
            Domain.Enums.TicketHistoryAction.CommentAdded => "Comentário adicionado",
            Domain.Enums.TicketHistoryAction.CategoryChanged => "Categoria alterada",
            Domain.Enums.TicketHistoryAction.Updated => "Atualizado",
            Domain.Enums.TicketHistoryAction.Deleted => "Deletado",
            _ => action.ToString()
        };

        /// <inheritdoc />
        public async Task<AppResult<AccountDetailResponse>> UpdateAsync(int id, UpdateAccountRequest request)
        {
            var acc = await _accountRepository.GetByIdAsync(id);
            if (acc == null) return AppResult<AccountDetailResponse>.Fail("Não encontrado");
            bool changed = false;
            if (!string.IsNullOrWhiteSpace(request.Name) && request.Name != acc.Name)
            {
                acc.Name = request.Name.Trim();
                changed = true;
            }
            if (!string.IsNullOrWhiteSpace(request.Status))
            {
                var st = request.Status.ToLower();
                var newStatus = acc.Status;
                if (st == "active") newStatus = Domain.Enums.AccountStatus.Active;
                else if (st == "inactive" || st == "disabled") newStatus = Domain.Enums.AccountStatus.Disabled;
                else if (st == "deleted") newStatus = Domain.Enums.AccountStatus.Deleted;
                if (newStatus != acc.Status)
                {
                    acc.Status = newStatus; changed = true;
                }
            }
            if (changed)
            {
                await _accountRepository.UpdateAsync(acc);
            }
            // Admin toggle
            if (request.IsAdmin.HasValue && _roleRepository != null)
            {
                var roles = await _accountRepository.GetRolesAsync(id);
                var isAdmin = roles.Any(r => r.Name.ToLower() == "admin");
                if (request.IsAdmin.Value && !isAdmin)
                {
                    var allRoles = await _roleRepository.GetAllAsync();
                    var adminRole = allRoles.FirstOrDefault(r => r != null && r.Name.ToLower() == "admin");
                    if (adminRole != null)
                        await _accountRepository.AssignRoleAsync(id, adminRole.Id);
                }
                else if (!request.IsAdmin.Value && isAdmin)
                {
                    await _accountRepository.RemoveRoleAsync(id, "admin");
                }
            }
            var updatedRoles = await _accountRepository.GetRolesAsync(id);
            var dto = new AccountDetailResponse
            {
                Id = acc.Id,
                Name = acc.Name,
                Email = acc.Email,
                Status = acc.Status.ToString(),
                IsAdmin = updatedRoles.Any(r => r.Name.ToLower() == "admin"),
                CreatedAt = acc.CreatedAt
            };
            return AppResult<AccountDetailResponse>.Ok(dto);
        }

        /// <inheritdoc />
        public async Task<AppResult<IEnumerable<AccountHistoryItem>>> GetHistoryAsync(int id, int take = 50)
        {
            if (take <= 0) take = 50; else if (take > 200) take = 200;
            var items = await _ticketHistoryRepository.ListByAccountAsync(id, take);
            var mapped = items.Select(h => new AccountHistoryItem
            {
                TicketId = h.TicketId,
                TicketCode = h.Ticket?.Code,
                Action = h.Action.ToString(),
                ActionLabel = TranslateAction(h.Action),
                Description = h.Description,
                CreatedAt = h.CreatedAt
            });
            return AppResult<IEnumerable<AccountHistoryItem>>.Ok(mapped);
        }

        /// <inheritdoc />
        public async Task<AppResult<PagedResult<AccountHistoryItem>>> GetHistoryPagedAsync(int id, int page = 1, int pageSize = 10, string? action = null, DateTime? from = null, DateTime? to = null)
        {
            if (page <= 0) page = 1;
            if (pageSize <= 0) pageSize = 10;
            if (pageSize > 100) pageSize = 100;
            Domain.Enums.TicketHistoryAction? actionFilter = null;
            if (!string.IsNullOrWhiteSpace(action) && Enum.TryParse<Domain.Enums.TicketHistoryAction>(action, true, out var parsed))
                actionFilter = parsed;
            var (items, total) = await _ticketHistoryRepository.ListByAccountPagedAsync(id, page, pageSize, actionFilter, from, to);
            var list = items.Select(h => new AccountHistoryItem
            {
                TicketId = h.TicketId,
                TicketCode = h.Ticket?.Code,
                TicketTitle = h.Ticket?.Title,
                TicketStatus = TranslateStatus(h.Ticket?.Status.ToString()),
                TicketPriority = TranslatePriority(h.Ticket?.Priority.ToString()),
                Action = h.Action.ToString(),
                ActionLabel = TranslateAction(h.Action),
                Description = LocalizeDescription(h.Description),
                CreatedAt = h.CreatedAt
            }).ToList();
            var paged = new PagedResult<AccountHistoryItem>(list, total, page, pageSize);
            return AppResult<PagedResult<AccountHistoryItem>>.Ok(paged);
        }
    }
}

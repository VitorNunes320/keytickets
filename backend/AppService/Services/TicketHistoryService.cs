using AppService.DTOs.Common;
using AppService.DTOs.Tickets;
using AppService.Interfaces;
using CrossCutting.Results;
using Domain.Enums;
using Repository.Interfaces;

namespace AppService.Services
{
    /// <summary>
    /// Service for querying ticket history entries.
    /// </summary>
    public class TicketHistoryService : ITicketHistoryService
    {
        private readonly ITicketHistoryRepository _repository;
        private static readonly Dictionary<TicketHistoryAction, string> ActionLabels = new()
        {
            [TicketHistoryAction.Created] = "Ticket criado",
            [TicketHistoryAction.StatusChanged] = "Status alterado",
            [TicketHistoryAction.PriorityChanged] = "Prioridade alterada",
            [TicketHistoryAction.Assigned] = "Ticket atribuído",
            [TicketHistoryAction.CommentAdded] = "Comentário adicionado",
            [TicketHistoryAction.CategoryChanged] = "Categoria alterada",
            [TicketHistoryAction.Updated] = "Ticket atualizado",
            [TicketHistoryAction.Deleted] = "Ticket deletado"
        };

        private static readonly Dictionary<string,string> StatusTranslations = new(StringComparer.OrdinalIgnoreCase)
        {
            ["Open"] = "Aberto",
            ["InProgress"] = "Em andamento",
            ["Progress"] = "Em andamento",
            ["Resolved"] = "Resolvido",
            ["Closed"] = "Fechado",
            ["Reopened"] = "Reaberto"
        };
        private static readonly Dictionary<string,string> PriorityTranslations = new(StringComparer.OrdinalIgnoreCase)
        {
            ["Low"] = "Baixa",
            ["Medium"] = "Média",
            ["High"] = "Alta",
            ["Urgent"] = "Urgente"
        };

        private static string LocalizeToken(string? token)
        {
            if (string.IsNullOrWhiteSpace(token)) return token ?? string.Empty;
            if (StatusTranslations.TryGetValue(token, out var st)) return st;
            if (PriorityTranslations.TryGetValue(token, out var pr)) return pr;
            return token;
        }

        private static string LocalizeDescription(string? description)
        {
            if (string.IsNullOrWhiteSpace(description)) return description ?? string.Empty;
            return System.Text.RegularExpressions.Regex.Replace(description, "'([^']+)'", m => "'" + LocalizeToken(m.Groups[1].Value) + "'");
        }
        /// <summary>
        /// ctor
        /// </summary>
        public TicketHistoryService(ITicketHistoryRepository repository)
        {
            _repository = repository;
        }

        /// <inheritdoc />
        public async Task<AppResult<PagedResult<HistoryItemDto>>> ListAsync(HistoryListRequest request)
        {
            // Interpretar period se fornecido
            DateTime? from = request.From;
            DateTime? to = request.To;
            if (!string.IsNullOrWhiteSpace(request.Period))
            {
                var now = DateTime.UtcNow;
                switch (request.Period.ToLower())
                {
                    case "today":
                        from = new DateTime(now.Year, now.Month, now.Day, 0,0,0, DateTimeKind.Utc);
                        to = from.Value.AddDays(1);
                        break;
                    case "week":
                        var diff = (int)now.DayOfWeek; // Sunday=0
                        var weekStart = now.Date.AddDays(-diff);
                        from = weekStart;
                        to = weekStart.AddDays(7);
                        break;
                    case "month":
                        var monthStart = new DateTime(now.Year, now.Month, 1, 0,0,0, DateTimeKind.Utc);
                        from = monthStart;
                        to = monthStart.AddMonths(1);
                        break;
                    case "all":
                        from = null; to = null; break;
                }
            }

            var (items, total) = await _repository.ListAsync(
                request.Page,
                request.PageSize,
                request.Search,
                request.Action,
                request.TicketId,
                from,
                to);

            var dtoItems = items.Select(h => new HistoryItemDto
            {
                Id = h.Id,
                TicketId = h.TicketId,
                TicketCode = h.Ticket?.Code,
                Action = h.Action,
                Description = LocalizeDescription(h.Description),
                OldValue = string.IsNullOrWhiteSpace(h.OldValue) ? h.OldValue : LocalizeToken(h.OldValue),
                NewValue = string.IsNullOrWhiteSpace(h.NewValue) ? h.NewValue : LocalizeToken(h.NewValue),
                CreatedByAccountId = h.CreatedByAccountId,
                CreatedByName = h.CreatedByAccount?.Name,
                CreatedAt = h.CreatedAt
            }).ToList();

            var paged = new PagedResult<HistoryItemDto>(dtoItems, total, request.Page, request.PageSize);
            return AppResult<PagedResult<HistoryItemDto>>.Ok(paged);
        }
    }
}

using System.Threading.Tasks;
using AppService.DTOs.Tickets;
using AppService.DTOs.Common;
using CrossCutting.Results;

namespace AppService.Interfaces
{
    /// <summary>
    /// Ticket service abstraction.
    /// </summary>
    public interface ITicketService
    {
        /// <summary>
        /// Creates a new ticket.
        /// </summary>
        Task<AppResult<TicketResponse>> CreateAsync(CreateTicketRequest request, string userId);

        /// <summary>
        /// Returns dashboard aggregated summary.
        /// </summary>
        Task<AppResult<TicketDashboardSummary>> GetDashboardAsync();

        /// <summary>
        /// Lists top N tickets assigned to an account (for dashboard quick view).
        /// </summary>
        Task<List<RecentTicketItem>> ListAssignedToAsync(int accountId, int take = 5);

        /// <summary>
        /// Lists tickets with optional filters and pagination.
        /// </summary>
        Task<AppResult<PagedResult<TicketListItem>>> ListAsync(TicketListRequest request);

        /// <summary>
        /// Returns a ticket by its id.
        /// </summary>
        Task<AppResult<TicketResponse>> GetByIdAsync(Guid id);

    /// <summary>
    /// Returns a ticket by its code (case-insensitive).
    /// </summary>
    Task<AppResult<TicketResponse>> GetByCodeAsync(string code);

        /// <summary>
        /// Returns a ticket by identifier (guid or code TCK-XXXXX).
        /// </summary>
        Task<AppResult<TicketResponse>> GetByIdentifierAsync(string identifier);

        /// <summary>
        /// Updates only the status of a ticket.
        /// </summary>
        Task<AppResult<TicketResponse>> UpdateStatusAsync(Guid id, UpdateTicketStatusRequest request, string performedByUserId);

        /// <summary>
        /// Assigns (or unassigns) a ticket to an account.
        /// </summary>
        /// <param name="id">Ticket id</param>
        /// <param name="assignedToAccountId">Account id or null to remove assignment</param>
        /// <param name="performedByUserId">User performing action</param>
        Task<AppResult<TicketResponse>> AssignAsync(Guid id, int? assignedToAccountId, string performedByUserId);

        /// <summary>
        /// Updates mutable fields of a ticket (title, description, priority, category).
        /// </summary>
        Task<AppResult<TicketResponse>> UpdateAsync(Guid id, UpdateTicketRequest request, string performedByUserId);

        /// <summary>
        /// Soft deletes a ticket.
        /// </summary>
        Task<AppResult<bool>> SoftDeleteAsync(Guid id, string performedByUserId);
    }
}

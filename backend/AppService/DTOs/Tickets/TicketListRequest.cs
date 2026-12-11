using Domain.Enums;

namespace AppService.DTOs.Tickets
{
    /// <summary>
    /// Request model for listing tickets with optional filters and pagination.
    /// </summary>
    public class TicketListRequest
    {
        /// <summary>Optional free text to search in title, description or code.</summary>
        public string? Search { get; set; }
        /// <summary>Optional status filter.</summary>
        public TicketStatus? Status { get; set; }
        /// <summary>Optional priority filter.</summary>
        public TicketPriority? Priority { get; set; }
        /// <summary>
        /// Optional account id the ticket is assigned to. When provided, only tickets whose AssignedToAccountId equals this value are returned.
        /// </summary>
        public int? AssignedToAccountId { get; set; }
    /// <summary>
    /// Optional email of the account the ticket is assigned to (case-insensitive exact match).
    /// Takes precedence over AssignedToAccountId when both are provided.
    /// </summary>
    public string? AssignedToEmail { get; set; }
        /// <summary>Page number (1-based).</summary>
        public int Page { get; set; } = 1;
        /// <summary>Page size (max 100 enforced at repository level).</summary>
        public int PageSize { get; set; } = 20;
    }
}

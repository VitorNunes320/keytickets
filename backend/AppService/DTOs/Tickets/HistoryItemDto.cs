using System;
using Domain.Enums;

namespace AppService.DTOs.Tickets
{
    /// <summary>
    /// Ticket history list item.
    /// </summary>
    public class HistoryItemDto
    {
        /// <summary>History entry id.</summary>
        public Guid Id { get; set; }
        /// <summary>Related ticket id.</summary>
        public Guid TicketId { get; set; }
        /// <summary>Human friendly ticket code (immutable).</summary>
        public string? TicketCode { get; set; }
        /// <summary>History action type.</summary>
        public TicketHistoryAction Action { get; set; }
        /// <summary>Description generated for the action.</summary>
        public string Description { get; set; } = string.Empty;
        /// <summary>Old value if applicable.</summary>
        public string? OldValue { get; set; }
        /// <summary>New value if applicable.</summary>
        public string? NewValue { get; set; }
        /// <summary>Account id of creator.</summary>
        public int CreatedByAccountId { get; set; }
        /// <summary>Name of creator.</summary>
        public string? CreatedByName { get; set; }
        /// <summary>Creation timestamp (UTC).</summary>
        public DateTime CreatedAt { get; set; }
    }
}

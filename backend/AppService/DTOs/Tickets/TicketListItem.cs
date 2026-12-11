using System;
using Domain.Enums;

namespace AppService.DTOs.Tickets
{
    /// <summary>Lightweight projection for ticket list.</summary>
    public class TicketListItem
    {
        /// <summary>Ticket Id.</summary>
        public Guid Id { get; set; }
    /// <summary>Readable code.</summary>
    public string Code { get; set; } = string.Empty;
        /// <summary>Ticket title.</summary>
        public string Title { get; set; } = string.Empty;
        /// <summary>Status value.</summary>
        public TicketStatus Status { get; set; }
        /// <summary>Priority value.</summary>
        public TicketPriority Priority { get; set; }
        /// <summary>Creation timestamp (UTC).</summary>
        public DateTime CreatedAt { get; set; }
        /// <summary>Last update timestamp (UTC).</summary>
        public DateTime? UpdatedAt { get; set; }
        /// <summary>Category name (optional).</summary>
        public string? CategoryName { get; set; }
        /// <summary>Creator name.</summary>
        public string? CreatedByName { get; set; }
        /// <summary>Assignee name (nullable).</summary>
        public string? AssignedToName { get; set; }
    }
}

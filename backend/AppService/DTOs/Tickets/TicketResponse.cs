using System;
using Domain.Enums;

namespace AppService.DTOs.Tickets
{
    /// <summary>
    /// Full ticket representation returned by the API.
    /// </summary>
    public class TicketResponse
    {
        /// <summary>Ticket id.</summary>
        public Guid Id { get; set; }
    /// <summary>Readable code.</summary>
    public string Code { get; set; } = string.Empty;
        /// <summary>Title.</summary>
        public string Title { get; set; } = string.Empty;
        /// <summary>Description.</summary>
        public string Description { get; set; } = string.Empty;
        /// <summary>Priority enum.</summary>
        public TicketPriority Priority { get; set; }
        /// <summary>Status enum.</summary>
        public TicketStatus Status { get; set; }
        /// <summary>Optional category id.</summary>
        public Guid? CategoryId { get; set; }
        /// <summary>Category name (if any).</summary>
        public string? CategoryName { get; set; }
        /// <summary>Creation timestamp (UTC).</summary>
        public DateTime CreatedAt { get; set; }
        /// <summary>Last update timestamp (UTC).</summary>
        public DateTime? UpdatedAt { get; set; }
        /// <summary>Name of creator account.</summary>
        public string? CreatedByName { get; set; }
        /// <summary>Name of assigned account.</summary>
        public string? AssignedToName { get; set; }
        /// <summary>Optional attachments (signed URL generated per request).</summary>
        public List<TicketAttachmentResponse>? Attachments { get; set; }
    }
}

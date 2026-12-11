using System;

namespace AppService.DTOs.Tickets
{
    /// <summary>
    /// DTO returned for an attachment record associated to a ticket.
    /// </summary>
    public class TicketAttachmentResponse
    {
        /// <summary>Attachment identifier.</summary>
        public Guid Id { get; set; }
        /// <summary>Original file name (without sanitization).</summary>
        public string FileName { get; set; } = string.Empty;
        /// <summary>Lowercase file extension without leading dot.</summary>
        public string Extension { get; set; } = string.Empty;
        /// <summary>Detected content type.</summary>
        public string ContentType { get; set; } = string.Empty;
        /// <summary>Size in bytes.</summary>
        public long Size { get; set; }
        /// <summary>Short-lived signed API download URL.</summary>
        public string Url { get; set; } = string.Empty;
        /// <summary>Creation timestamp (UTC).</summary>
        public DateTime CreatedAt { get; set; }
    }
}

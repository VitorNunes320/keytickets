using System;

namespace Domain.Entities
{
    public class TicketAttachment
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid TicketId { get; set; }
        public Ticket? Ticket { get; set; }
        /// <summary>Original file name provided by user.</summary>
        public string FileName { get; set; } = string.Empty;
        /// <summary>Lowercase file extension (without leading dot) for preview logic.</summary>
        public string Extension { get; set; } = string.Empty;
        /// <summary>MIME content type.</summary>
        public string ContentType { get; set; } = string.Empty;
        /// <summary>File size in bytes.</summary>
        public long Size { get; set; }
        /// <summary>Private file path relative to the VPS attachment volume.</summary>
        public string StoragePath { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}

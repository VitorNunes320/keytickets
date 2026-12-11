using System;
using Domain.Enums;

namespace Domain.Entities
{
    public class Ticket
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        /// <summary>
        /// Human friendly immutable code (e.g. TCK-ABCDE) unique.
        /// </summary>
        public string Code { get; set; } = string.Empty;
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public TicketPriority Priority { get; set; } = TicketPriority.Medium;
        public TicketStatus Status { get; set; } = TicketStatus.Open;
        public Guid? CategoryId { get; set; }
        public TicketCategory? Category { get; set; }
    public int CreatedByAccountId { get; set; }
    public Account? CreatedByAccount { get; set; }
        public int? AssignedToAccountId { get; set; }
        public Account? AssignedToAccount { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }
        public DateTime? DeletedAt { get; set; }
    }
}

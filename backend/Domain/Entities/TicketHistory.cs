using System;
using Domain.Enums;

namespace Domain.Entities
{
    public class TicketHistory
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid TicketId { get; set; }
        public Ticket? Ticket { get; set; }
        public TicketHistoryAction Action { get; set; }
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        public string Description { get; set; } = string.Empty;
        public int CreatedByAccountId { get; set; }
        public Account? CreatedByAccount { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}

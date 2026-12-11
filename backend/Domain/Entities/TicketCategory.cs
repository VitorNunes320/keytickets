using System;
using System.Collections.Generic;

namespace Domain.Entities
{
    public class TicketCategory
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool Active { get; set; } = true;
        public ICollection<Ticket> Tickets { get; set; } = new List<Ticket>();
    }
}

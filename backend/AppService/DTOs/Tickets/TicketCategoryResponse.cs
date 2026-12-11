using System;

namespace AppService.DTOs.Tickets
{
    public class TicketCategoryResponse
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool Active { get; set; }
    }
}

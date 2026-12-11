using System;
using Domain.Enums;

namespace AppService.DTOs.Tickets
{
    public class CreateTicketRequest
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.StringLength(120, MinimumLength = 5)]
        public string Title { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.StringLength(5000, MinimumLength = 10)]
        public string Description { get; set; } = string.Empty;
        public TicketPriority Priority { get; set; } = TicketPriority.Medium;
        public Guid? CategoryId { get; set; }
    }
}

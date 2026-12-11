using System;
using Domain.Enums;

namespace AppService.DTOs.Tickets
{
    /// <summary>
    /// Partial update request for a ticket. Fields left null are ignored.
    /// </summary>
    public class UpdateTicketRequest
    {
        [System.ComponentModel.DataAnnotations.StringLength(120, MinimumLength = 5)]
        public string? Title { get; set; }
        [System.ComponentModel.DataAnnotations.StringLength(5000, MinimumLength = 10)]
        public string? Description { get; set; }
        public TicketPriority? Priority { get; set; }
        public Guid? CategoryId { get; set; }
    }
}

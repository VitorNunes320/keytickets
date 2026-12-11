using System;

namespace AppService.DTOs.Tickets
{
    public class UpdateTicketCategoryRequest
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.StringLength(100, MinimumLength = 2)]
        public string Name { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.MaxLength(1000)]
        public string? Description { get; set; }
        public bool Active { get; set; } = true;
    }
}

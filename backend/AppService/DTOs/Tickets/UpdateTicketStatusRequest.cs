using Domain.Enums;

namespace AppService.DTOs.Tickets
{
    public class UpdateTicketStatusRequest
    {
        public TicketStatus Status { get; set; }
    }
}

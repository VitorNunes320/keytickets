using System.ComponentModel.DataAnnotations;

namespace AppService.DTOs.Tickets
{
    /// <summary>
    /// Request body to assign (or unassign) a ticket.
    /// </summary>
    public class AssignTicketRequest
    {
        /// <summary>Account id to assign or null to remove assignment.</summary>
        public int? AssignedToAccountId { get; set; }
    }
}

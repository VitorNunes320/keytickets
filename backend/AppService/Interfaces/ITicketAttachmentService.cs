using AppService.DTOs.Tickets;
using Microsoft.AspNetCore.Http;

namespace AppService.Interfaces
{
    /// <summary>
    /// Service responsible for managing ticket attachments lifecycle.
    /// </summary>
    public interface ITicketAttachmentService
    {
        /// <summary>
        /// Lists all attachments for a ticket.
        /// </summary>
        Task<AttachmentDownload?> OpenAsync(Guid attachmentId, long expires, string? signature, CancellationToken ct = default);
        Task<IList<TicketAttachmentResponse>> ListAsync(Guid ticketId);
        /// <summary>
        /// Uploads a new attachment for a ticket.
        /// </summary>
        Task<TicketAttachmentResponse?> UploadAsync(Guid ticketId, IFormFile file, int createdByAccountId, CancellationToken ct = default);
        /// <summary>
        /// Deletes an attachment belonging to a ticket.
        /// </summary>
        Task<bool> DeleteAsync(Guid ticketId, Guid attachmentId, int requestAccountId, CancellationToken ct = default);
    }
}

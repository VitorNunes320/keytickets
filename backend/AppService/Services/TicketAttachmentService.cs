using AppService.DTOs.Tickets;
using AppService.Interfaces;
using Data.Contexts;
using Domain.Entities;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace AppService.Services;

public sealed class TicketAttachmentService(AppDbContext db, LocalAttachmentStorage storage,
    AttachmentLinks links, ILogger<TicketAttachmentService> logger) : ITicketAttachmentService
{
    public async Task<IList<TicketAttachmentResponse>> ListAsync(Guid ticketId)
    {
        var attachments = await db.TicketAttachments.AsNoTracking()
            .Where(a => a.TicketId == ticketId && a.Ticket != null && a.Ticket.DeletedAt == null)
            .OrderBy(a => a.CreatedAt).ToListAsync();
        return attachments.Select(ToResponse).ToList();
    }

    public async Task<TicketAttachmentResponse?> UploadAsync(Guid ticketId, IFormFile file,
        int createdByAccountId, CancellationToken ct = default)
    {
        if (!await db.Tickets.AnyAsync(t => t.Id == ticketId && t.DeletedAt == null, ct)) return null;
        if (createdByAccountId <= 0) throw new InvalidDataException("Invalid account.");
        var (name, extension, type) = await AttachmentValidation.ValidateAsync(file, ct);
        var entity = new TicketAttachment
        {
            TicketId = ticketId, FileName = name, Extension = extension, ContentType = type,
            Size = file.Length, StoragePath = $"tickets/{ticketId}/{Guid.NewGuid():N}.{extension}"
        };
        await using var source = file.OpenReadStream();
        await storage.WriteAsync(entity.StoragePath, ticketId, source, ct);
        try
        {
            db.TicketAttachments.Add(entity);
            await db.SaveChangesAsync(ct);
        }
        catch
        {
            storage.Delete(entity.StoragePath, ticketId);
            throw;
        }
        return ToResponse(entity);
    }

    public async Task<bool> DeleteAsync(Guid ticketId, Guid attachmentId, int requestAccountId, CancellationToken ct = default)
    {
        var entity = await db.TicketAttachments.FirstOrDefaultAsync(a => a.Id == attachmentId && a.TicketId == ticketId, ct);
        if (entity is null) return false;
        storage.Delete(entity.StoragePath, ticketId);
        db.TicketAttachments.Remove(entity);
        await db.SaveChangesAsync(ct);
        return true;
    }

    public async Task<AttachmentDownload?> OpenAsync(Guid attachmentId, long expires, string? signature, CancellationToken ct = default)
    {
        if (!links.Validate(attachmentId, expires, signature)) return null;
        var attachment = await db.TicketAttachments.AsNoTracking().FirstOrDefaultAsync(a =>
            a.Id == attachmentId && a.Ticket != null && a.Ticket.DeletedAt == null, ct);
        if (attachment is null) return null;
        try
        {
            var stream = storage.OpenRead(attachment.StoragePath, attachment.TicketId);
            if (stream is null) return null;
            try
            {
                return new AttachmentDownload(stream, AttachmentValidation.ContentTypeFor(attachment.Extension), attachment.FileName);
            }
            catch { await stream.DisposeAsync(); throw; }
        }
        catch (InvalidDataException ex)
        {
            logger.LogWarning(ex, "Invalid attachment path or type for {AttachmentId}", attachmentId);
            return null;
        }
    }

    private TicketAttachmentResponse ToResponse(TicketAttachment entity) => new()
    {
        Id = entity.Id, FileName = entity.FileName, Extension = entity.Extension,
        ContentType = entity.ContentType, Size = entity.Size, CreatedAt = entity.CreatedAt,
        Url = links.Create(entity.Id)
    };
}

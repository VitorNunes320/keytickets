namespace AppService.DTOs.Tickets;

public sealed record AttachmentDownload(Stream Content, string ContentType, string FileName);

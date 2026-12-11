using AppService.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;

namespace KeyTickets.Api.Controllers;

/// <summary>
/// Serves time-limited HMAC-signed ticket attachment downloads.
/// </summary>
[ApiController]
[Route("api/attachments")]
public sealed class AttachmentsController(ITicketAttachmentService attachments) : ControllerBase
{
    private static readonly HashSet<string> InlineSafeTypes = new(StringComparer.OrdinalIgnoreCase)
    {
        "image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf", "text/plain"
    };

    // Possession of a valid, short-lived HMAC link authorizes this download only.
    /// <summary>Streams attachment content when the signed query parameters are valid.</summary>
    [AllowAnonymous]
    [HttpGet("{id:guid}/content")]
    public async Task<IActionResult> Content(Guid id, [FromQuery] long expires, [FromQuery] string? signature, CancellationToken ct)
    {
        var download = await attachments.OpenAsync(id, expires, signature, ct);
        if (download is null) return NotFound();

        var dispositionType = InlineSafeTypes.Contains(download.ContentType) ? "inline" : "attachment";
        Response.Headers.CacheControl = "private, no-store";
        Response.Headers["Content-Security-Policy"] = "default-src 'none'; sandbox";
        Response.Headers.ContentDisposition = new ContentDispositionHeaderValue(dispositionType) { FileNameStar = download.FileName }.ToString();
        return File(download.Content, download.ContentType, enableRangeProcessing: true);
    }
}

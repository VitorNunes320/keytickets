using AppService.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Net.Http.Headers;

namespace KeyTickets.Api.Controllers;

[ApiController]
[Route("api/attachments")]
public sealed class AttachmentsController(ITicketAttachmentService attachments) : ControllerBase
{
    // Possession of a valid, short-lived HMAC link authorizes this download only.
    [AllowAnonymous]
    [HttpGet("{id:guid}/content")]
    public async Task<IActionResult> Content(Guid id, [FromQuery] long expires, [FromQuery] string? signature, CancellationToken ct)
    {
        var download = await attachments.OpenAsync(id, expires, signature, ct);
        if (download is null) return NotFound();
        Response.Headers.CacheControl = "private, no-store";
        Response.Headers.ContentDisposition = new ContentDispositionHeaderValue("inline") { FileNameStar = download.FileName }.ToString();
        return File(download.Content, download.ContentType, enableRangeProcessing: true);
    }
}

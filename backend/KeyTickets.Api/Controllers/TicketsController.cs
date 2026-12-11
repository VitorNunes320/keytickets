using AppService.Extensions;
using AppService.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using AppService.DTOs.Tickets;

namespace KeyTickets.Api.Controllers
{
    /// <summary>
    /// Controlador respons�vel pelo gerenciamento de tickets/tarefas
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TicketsController : ControllerBase
    {
    private readonly ITicketService _ticketService;
    private readonly ITicketAttachmentService _attachmentService;
        
        /// <summary>
        /// Construtor do controlador de tickets
        /// </summary>
        /// <param name="ticketService">Servi�o de tickets</param>
        /// <summary>
        /// ctor
        /// </summary>
    /// <param name="attachmentService">Attachment service</param>
        public TicketsController(ITicketService ticketService, ITicketAttachmentService attachmentService)
        {
            _ticketService = ticketService;
            _attachmentService = attachmentService;
        }

        /// <summary>
        /// Cria um novo ticket/tarefa
        /// </summary>
        /// <param name="request">Dados do novo ticket</param>
        /// <returns>Ticket criado</returns>
        /// <response code="201">Ticket criado com sucesso</response>
        /// <response code="400">Dados de entrada inv�lidos</response>
        /// <response code="401">Token de acesso n�o fornecido ou inv�lido</response>
        /// <response code="500">Erro interno do servidor</response>
        [HttpPost]
        [ProducesResponseType(typeof(TicketResponse), 201)]
        [ProducesResponseType(typeof(ValidationProblemDetails), 400)]
        [ProducesResponseType(typeof(ProblemDetails), 401)]
        [ProducesResponseType(typeof(ProblemDetails), 500)]
        public async Task<IActionResult> Create([FromBody] CreateTicketRequest request)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            var result = await _ticketService.CreateAsync(request, userId);
            return result.ToActionResult();
        }

        /// <summary>
        /// Lista tickets com filtros opcionais.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> List([FromQuery] string? search,
            [FromQuery] Domain.Enums.TicketStatus? status,
            [FromQuery] Domain.Enums.TicketPriority? priority,
            [FromQuery] int? assignedToAccountId,
            [FromQuery] string? assignedToEmail,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            var request = new TicketListRequest
            {
                Search = search,
                Status = status,
                Priority = priority,
                AssignedToAccountId = assignedToAccountId,
                AssignedToEmail = assignedToEmail,
                Page = Math.Clamp(page, 1, 100_000),
                PageSize = Math.Clamp(pageSize, 1, 100)
            };
            var result = await _ticketService.ListAsync(request);
            return result.ToActionResult();
        }

        /// <summary>
        /// Summary dashboard data (counts, recent, last7days)
        /// </summary>
        [HttpGet("summary")]
        public async Task<IActionResult> Summary()
        {
            var result = await _ticketService.GetDashboardAsync();
            return result.ToActionResult();
        }

        /// <summary>
        /// Returns top assigned tickets for the current user.
        /// </summary>
        [HttpGet("assigned/my" )]
        public async Task<IActionResult> AssignedToMe([FromQuery] int take = 5)
        {
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (!int.TryParse(userIdStr, out var accountId)) return BadRequest("Invalid user id");
            var list = await _ticketService.ListAssignedToAsync(accountId, Math.Clamp(take, 1, 50));
            return Ok(list);
        }

        /// <summary>
        /// Obtém um ticket pelo identificador que pode ser GUID ou Código (TCK-XXXXX).
        /// </summary>
        /// <param name="identifier">Guid ou código</param>
        /// <response code="200">Ticket encontrado</response>
        /// <response code="404">Não encontrado</response>
        [HttpGet("{identifier}")]
        [ProducesResponseType(typeof(TicketResponse), 200)]
        [ProducesResponseType(typeof(ProblemDetails), 404)]
        public async Task<IActionResult> GetByIdentifier(string identifier)
        {
            var result = await _ticketService.GetByIdentifierAsync(identifier);
            if (!result.Success) return NotFound();
            return Ok(result.Data);
        }

        /// <summary>
        /// Atualiza somente o status de um ticket (aceita GUID ou código).
        /// </summary>
        [HttpPatch("{identifier}/status")]
        [ProducesResponseType(typeof(TicketResponse), 200)]
        [ProducesResponseType(typeof(ProblemDetails), 404)]
        public async Task<IActionResult> UpdateStatus(string identifier, [FromBody] UpdateTicketStatusRequest request)
        {
            var id = await ResolveIdAsync(identifier);
            if (id == null) return NotFound();
            var result = await _ticketService.UpdateStatusAsync(id.Value, request, User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            if (!result.Success) return NotFound();
            return Ok(result.Data);
        }

        /// <summary>
        /// Atribui (ou remove atribuição) de um ticket (aceita GUID ou código).
        /// </summary>
        [HttpPatch("{identifier}/assign")]
        [ProducesResponseType(typeof(TicketResponse), 200)]
        [ProducesResponseType(typeof(ProblemDetails), 404)]
        public async Task<IActionResult> Assign(string identifier, [FromBody] AssignTicketRequest request)
        {
            var id = await ResolveIdAsync(identifier);
            if (id == null) return NotFound();
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            var result = await _ticketService.AssignAsync(id.Value, request.AssignedToAccountId, userId);
            if (!result.Success) return NotFound();
            return Ok(result.Data);
        }

        /// <summary>
        /// Atualiza campos editáveis de um ticket (aceita GUID ou código).
        /// </summary>
        [HttpPatch("{identifier}")]
        [ProducesResponseType(typeof(TicketResponse), 200)]
        [ProducesResponseType(typeof(ProblemDetails), 404)]
        public async Task<IActionResult> Update(string identifier, [FromBody] UpdateTicketRequest request)
        {
            var id = await ResolveIdAsync(identifier);
            if (id == null) return NotFound();
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            var result = await _ticketService.UpdateAsync(id.Value, request, userId);
            if (!result.Success) return NotFound();
            return Ok(result.Data);
        }

        /// <summary>
        /// Soft delete de um ticket (aceita GUID ou código). Requer perfil admin.
        /// </summary>
        [Authorize(Roles = "admin")]
        [HttpDelete("{identifier}")]
        [ProducesResponseType(typeof(void), 204)]
        [ProducesResponseType(typeof(ProblemDetails), 403)]
        [ProducesResponseType(typeof(ProblemDetails), 404)]
        public async Task<IActionResult> Delete(string identifier)
        {
            var id = await ResolveIdAsync(identifier);
            if (id == null) return NotFound();
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            var result = await _ticketService.SoftDeleteAsync(id.Value, userId);
            if (!result.Success) return NotFound();
            return NoContent();
        }

        /// <summary>Lista anexos do ticket.</summary>
        [HttpGet("{identifier}/attachments")]
        public async Task<IActionResult> ListAttachments(string identifier)
        {
            var id = await ResolveIdAsync(identifier);
            if (id == null) return NotFound();
            var list = await _attachmentService.ListAsync(id.Value);
            return Ok(list);
        }

        /// <summary>Faz upload de um ou mais anexos para o ticket.</summary>
        [HttpPost("{identifier}/attachments")]
        [RequestSizeLimit(25_000_000)]
        public async Task<IActionResult> UploadAttachments(string identifier, [FromForm] List<IFormFile> files)
        {
            var id = await ResolveIdAsync(identifier);
            if (id == null) return NotFound();
            if (files == null || files.Count == 0 || files.Count > 10) return BadRequest("Nenhum arquivo");
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (!int.TryParse(userIdStr, out var userId)) return Unauthorized();
            var responses = new List<TicketAttachmentResponse>();
            foreach (var f in files)
            {
                try
                {
                    var uploaded = await _attachmentService.UploadAsync(id.Value, f, userId);
                    if (uploaded != null) responses.Add(uploaded);
                }
                catch (InvalidDataException)
                {
                    return BadRequest(new { message = "Arquivo invalido. Verifique formato e tamanho (maximo 10 MB)." });
                }
                catch (Exception)
                {
                    return Problem(statusCode: 502, title: "Falha ao salvar o anexo.");
                }
            }
            return StatusCode(201, responses);
        }

        /// <summary>Remove um anexo específico.</summary>
        [HttpDelete("{identifier}/attachments/{attachmentId}")]
        public async Task<IActionResult> DeleteAttachment(string identifier, Guid attachmentId)
        {
            var id = await ResolveIdAsync(identifier);
            if (id == null) return NotFound();
            var userIdStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? string.Empty;
            if (!int.TryParse(userIdStr, out var userId)) return Unauthorized();
            var ok = await _attachmentService.DeleteAsync(id.Value, attachmentId, userId);
            if (!ok) return NotFound();
            return NoContent();
        }

        private async Task<Guid?> ResolveIdAsync(string identifier)
        {
            var byCode = await _ticketService.GetByIdentifierAsync(identifier);
            return byCode.Success && byCode.Data != null ? byCode.Data.Id : null;
        }
    }
}

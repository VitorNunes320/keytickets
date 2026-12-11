using AppService.DTOs.Common;
using AppService.DTOs.Tickets;
using AppService.Interfaces;
using CrossCutting.Results;
using Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KeyTickets.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles="admin")]
    public class TicketHistoryController : ControllerBase
    {
        private readonly ITicketHistoryService _historyService;
        public TicketHistoryController(ITicketHistoryService historyService)
        {
            _historyService = historyService;
        }

        /// <summary>
        /// List ticket history entries with optional filters.
        /// </summary>
        /// <param name="page">Page number (1)</param>
        /// <param name="pageSize">Page size (default 20)</param>
        /// <param name="search">Search text</param>
        /// <param name="action">Action filter</param>
        /// <param name="ticketId">Specific ticket id</param>
        /// <param name="period">Shortcut period today|week|month|all</param>
        /// <returns>Paged history items</returns>
        [HttpGet]
        [ProducesResponseType(typeof(AppResult<PagedResult<HistoryItemDto>>), 200)]
        public async Task<IActionResult> Get(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] string? search = null,
            [FromQuery] TicketHistoryAction? action = null,
            [FromQuery] Guid? ticketId = null,
            [FromQuery] string? period = null)
        {
            var request = new HistoryListRequest
            {
                Page = page,
                PageSize = pageSize,
                Search = search,
                Action = action,
                TicketId = ticketId,
                Period = period
            };
            var result = await _historyService.ListAsync(request);
            return Ok(result);
        }
    }
}

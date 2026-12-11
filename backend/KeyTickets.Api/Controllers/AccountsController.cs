using AppService.DTOs.Accounts;
using AppService.Extensions;
using AppService.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace KeyTickets.Api.Controllers
{
    /// <summary>
    /// Controller for users/accounts listing (used for assignment autocomplete etc.).
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class AccountsController : ControllerBase
    {
        private readonly IAccountService _accountService;

        /// <summary>
        /// ctor
        /// </summary>
        public AccountsController(IAccountService accountService)
        {
            _accountService = accountService;
        }

        [HttpGet("assignable")]
        public async Task<IActionResult> Assignable([FromQuery] string? search, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            var result = await _accountService.ListAsync(new AccountListRequest
            { Search = search, Status = "active", Role = "all", Page = Math.Clamp(page, 1, 100_000), PageSize = Math.Clamp(pageSize, 1, 100) });
            if (!result.Success || result.Data is null) return BadRequest();
            return Ok(new { items = result.Data.Items.Select(a => new { a.Id, a.Name }), result.Data.Total, result.Data.Page, result.Data.PageSize });
        }

        /// <summary>
        /// Lists accounts (users) with optional search, status and role filters.
        /// </summary>
        /// <param name="search">Free text for name/email</param>
        /// <param name="status">active|inactive|deleted|all</param>
        /// <param name="role">admin|customer|all</param>
        /// <param name="page">Page number (1-based)</param>
        /// <param name="pageSize">Page size (max 100)</param>
        [Authorize]
        [Authorize(Roles = "admin")]
        [HttpGet]
        public async Task<IActionResult> List([FromQuery] string? search, [FromQuery] string? status, [FromQuery] string? role, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            page = Math.Clamp(page, 1, 100_000);
            pageSize = Math.Clamp(pageSize, 1, 100);
            // Accept UI alias "usuario" as equivalent to "customer" to keep backward compatibility
            if (!string.IsNullOrWhiteSpace(role))
            {
                var rl = role.Trim().ToLower();
                if (rl == "usuario") role = "customer"; // map UI term to internal term
            }
            var request = new AccountListRequest
            {
                Search = search,
                Status = string.IsNullOrWhiteSpace(status) ? null : status,
                Role = string.IsNullOrWhiteSpace(role) ? null : role,
                Page = page,
                PageSize = pageSize
            };
            var result = await _accountService.ListAsync(request);
            return result.ToActionResult();
        }

        /// <summary>Create a new user.</summary>
        [Authorize(Roles = "admin")]
        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateAccountRequest request)
        {
            var result = await _accountService.CreateAsync(request);
            if (!result.Success) return BadRequest(new { message = string.Join("; ", result.Errors) });
            return CreatedAtAction(nameof(GetById), new { id = result.Data!.Id }, result.Data);
        }

        /// <summary>Get user details by id.</summary>
        [Authorize(Roles = "admin")]
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var result = await _accountService.GetAsync(id);
            if (!result.Success) return NotFound();
            return Ok(result.Data);
        }

        /// <summary>Update user mutable fields.</summary>
        [Authorize(Roles = "admin")]
        [HttpPatch("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateAccountRequest request)
        {
            var result = await _accountService.UpdateAsync(id, request);
            if (!result.Success) return NotFound(new { message = string.Join("; ", result.Errors) });
            return Ok(result.Data);
        }

        /// <summary>
        /// Returns paginated ticket history for a user (account).
        /// </summary>
        [Authorize(Roles = "admin")]
        [HttpGet("{id:int}/history")]
        public async Task<IActionResult> GetHistory(int id, [FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string? action = null, [FromQuery] DateTime? from = null, [FromQuery] DateTime? to = null)
        {
            var result = await _accountService.GetHistoryPagedAsync(id, page, pageSize, action, from, to);
            return result.ToActionResult();
        }
    }
}

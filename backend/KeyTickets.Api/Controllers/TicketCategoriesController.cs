using AppService.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using AppService.Extensions;
using AppService.DTOs.Tickets;
using System;
using AppService.DTOs.Common;

namespace KeyTickets.Api.Controllers
{
    /// <summary>
    /// Controlador respons�vel pelo gerenciamento de categorias de tickets
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TicketCategoriesController : ControllerBase
    {
        private readonly ITicketCategoryService _service;
        
        /// <summary>
        /// Construtor do controlador de categorias de tickets
        /// </summary>
        /// <param name="service">Servi�o de categorias de tickets</param>
        public TicketCategoriesController(ITicketCategoryService service)
        {
            _service = service;
        }

        /// <summary>
        /// Busca paginada por categorias ativas
        /// </summary>
        /// <param name="q">Texto opcional para filtrar por nome (busca por similaridade, sem distin��o de mai�sculas/min�sculas)</param>
        /// <param name="page">N�mero da p�gina (baseado em 1)</param>
        /// <param name="pageSize">Tamanho da p�gina (m�ximo 50)</param>
        /// <returns>Lista paginada de categorias ativas</returns>
        /// <response code="200">Busca realizada com sucesso</response>
        /// <response code="400">Par�metros de busca inv�lidos</response>
        /// <response code="401">Token de acesso n�o fornecido ou inv�lido</response>
        /// <response code="500">Erro interno do servidor</response>
        [Authorize]
        [HttpGet("search")]
        [ProducesResponseType(typeof(PagedResult<TicketCategoryResponse>), 200)]
        [ProducesResponseType(typeof(ValidationProblemDetails), 400)]
        [ProducesResponseType(typeof(ProblemDetails), 401)]
        [ProducesResponseType(typeof(ProblemDetails), 500)]
        public async Task<IActionResult> Search([FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            page = Math.Clamp(page, 1, 100_000);
            pageSize = Math.Clamp(pageSize, 1, 50);
            var result = await _service.SearchAsync(q, page, pageSize);
                if (!result.Success) return Problem(result.Message);
            // Return plain object relying on HTTP status codes
            return Ok(result.Data);
        }

        /// <summary>
        /// Retorna todas as categorias ativas
        /// </summary>
        /// <returns>Lista de todas as categorias ativas</returns>
        /// <response code="200">Categorias obtidas com sucesso</response>
        /// <response code="401">Token de acesso não fornecido ou inválido</response>
        /// <response code="500">Erro interno do servidor</response>
        [Authorize]
        [HttpGet]
        [ProducesResponseType(typeof(List<TicketCategoryResponse>), 200)]
        [ProducesResponseType(typeof(ProblemDetails), 401)]
        [ProducesResponseType(typeof(ProblemDetails), 500)]
        public async Task<IActionResult> GetActive()
        {
            var result = await _service.GetActiveAsync();
            return result.ToActionResult();
        }

        /// <summary>
        /// Cria uma nova categoria
        /// </summary>
        /// <param name="request">Dados da nova categoria</param>
        /// <returns>Categoria criada</returns>
        /// <response code="201">Categoria criada com sucesso</response>
        /// <response code="400">Dados de entrada inv�lidos</response>
        /// <response code="401">Token de acesso não fornecido ou inválido</response>
        /// <response code="500">Erro interno do servidor</response>
        [Authorize]
        [HttpPost]
        [ProducesResponseType(typeof(TicketCategoryResponse), 201)]
        [ProducesResponseType(typeof(ValidationProblemDetails), 400)]
        [ProducesResponseType(typeof(ProblemDetails), 401)]
        [ProducesResponseType(typeof(ProblemDetails), 500)]
        public async Task<IActionResult> Create([FromBody] CreateTicketCategoryRequest request)
        {
            var result = await _service.CreateAsync(request);
            return result.ToActionResult();
        }

        /// <summary>
        /// Atualiza uma categoria existente
        /// </summary>
        /// <param name="id">ID da categoria a ser atualizada</param>
        /// <param name="request">Novos dados da categoria</param>
        /// <returns>Categoria atualizada</returns>
        /// <response code="200">Categoria atualizada com sucesso</response>
        /// <response code="400">Dados de entrada inv�lidos</response>
        /// <response code="401">Token de acesso n�o fornecido ou inv�lido</response>
        /// <response code="404">Categoria n�o encontrada</response>
        /// <response code="500">Erro interno do servidor</response>
        [Authorize(Roles = "admin")]
        [HttpPut("{id:guid}")]
        [ProducesResponseType(typeof(TicketCategoryResponse), 200)]
        [ProducesResponseType(typeof(ValidationProblemDetails), 400)]
        [ProducesResponseType(typeof(ProblemDetails), 401)]
        [ProducesResponseType(typeof(ProblemDetails), 403)]
        [ProducesResponseType(typeof(ProblemDetails), 404)]
        [ProducesResponseType(typeof(ProblemDetails), 500)]
        public async Task<IActionResult> Update(Guid id, [FromBody] UpdateTicketCategoryRequest request)
        {
            var result = await _service.UpdateAsync(id, request);
            return result.ToActionResult();
        }

        /// <summary>
        /// Desativa uma categoria (exclus�o l�gica)
        /// </summary>
        /// <param name="id">ID da categoria a ser desativada</param>
        /// <returns>Confirma��o da desativa��o</returns>
        /// <response code="200">Categoria desativada com sucesso</response>
        /// <response code="400">ID inv�lido</response>
        /// <response code="401">Token de acesso n�o fornecido ou inv�lido</response>
        /// <response code="403">Usu�rio n�o tem permiss�o de administrador</response>
        /// <response code="404">Categoria n�o encontrada</response>
        /// <response code="500">Erro interno do servidor</response>
        [Authorize(Roles="admin")]
        [HttpDelete("{id:guid}")]
        [ProducesResponseType(200)]
        [ProducesResponseType(typeof(ValidationProblemDetails), 400)]
        [ProducesResponseType(typeof(ProblemDetails), 401)]
        [ProducesResponseType(typeof(ProblemDetails), 403)]
        [ProducesResponseType(typeof(ProblemDetails), 404)]
        [ProducesResponseType(typeof(ProblemDetails), 500)]
        public async Task<IActionResult> Deactivate(Guid id)
        {
            var result = await _service.DeactivateAsync(id);
            return result.ToActionResult();
        }
    }
}

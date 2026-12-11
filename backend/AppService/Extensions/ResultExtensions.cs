using CrossCutting.Results;
using CrossCutting.Resources;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace AppService.Extensions
{
    /// <summary>
    /// Result extensions
    /// </summary>
    public static class ResultExtensions
    {
        /// <summary>
        /// Convert AppResult to IActionResult
        /// </summary>
        public static IActionResult ToActionResult<T>(this AppResult<T> result)
        {
            if (result.Success)
                return new OkObjectResult(result.Data);

            if (string.Equals(result.Message, Messages.NaoEncontrado, StringComparison.OrdinalIgnoreCase) ||
                string.Equals(result.Message, Messages.EntidadeNaoEncontrada, StringComparison.OrdinalIgnoreCase))
            {
                return new NotFoundObjectResult(result);
            }

            if (result.Errors?.Any() == true)
                return new BadRequestObjectResult(result);

            return new ObjectResult(result)
            {
                StatusCode = StatusCodes.Status500InternalServerError
            };
        }
    }
}

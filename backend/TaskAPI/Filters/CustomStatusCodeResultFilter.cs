using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.WebUtilities;

public class CustomStatusCodeResultFilter : IAsyncResultFilter
{
    public async Task OnResultExecutionAsync(ResultExecutingContext context, ResultExecutionDelegate next)
    {
        if (context.Result is StatusCodeResult statusCodeResult)
        {
            int statusCode = statusCodeResult.StatusCode;
            string? detail = statusCode switch
            {
                401 => "Autenticação é obrigatória para acessar este recurso.",
                403 => "Você não tem permissão para acessar este recurso.",
                404 => "Recurso não encontrado.",
                500 => "Ocorreu um erro inesperado.",
                _ => null
            };

            var problemDetails = new ProblemDetails
            {
                Status = statusCode,
                Title = ReasonPhrases.GetReasonPhrase(statusCode),
                Detail = detail
            };
            context.Result = new ObjectResult(problemDetails)
            {
                StatusCode = statusCode
            };
        }
        await next();
    }
}

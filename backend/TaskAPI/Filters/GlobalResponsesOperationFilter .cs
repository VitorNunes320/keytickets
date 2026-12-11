using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

public class GlobalResponsesOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        operation.Responses.TryAdd("500", new OpenApiResponse
        {
            Description = "Erro interno do servidor. Ocorreu uma exceção inesperada.",
            Content = {
                ["application/json"] = new OpenApiMediaType
                {
                    Schema = context.SchemaGenerator.GenerateSchema(typeof(ProblemDetails), context.SchemaRepository)
                }
            }
        });

        operation.Responses.TryAdd("400", new OpenApiResponse
        {
            Description = "Requisição inválida. Um ou mais campos estão incorretos.",
            Content = {
                ["application/json"] = new OpenApiMediaType
                {
                    Schema = context.SchemaGenerator.GenerateSchema(typeof(ValidationProblemDetails), context.SchemaRepository)
                }
            }
        });

        var hasAuthorize = context.MethodInfo.DeclaringType.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any() ||
                           context.MethodInfo.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any();

        if (hasAuthorize)
        {
            operation.Responses.TryAdd("401", new OpenApiResponse
            {
                Description = "Não autorizado. Token ou credenciais ausentes ou inválidas.",
                Content = {
                    ["application/json"] = new OpenApiMediaType
                    {
                        Schema = context.SchemaGenerator.GenerateSchema(typeof(ProblemDetails), context.SchemaRepository)
                    }
                }
            });

            var hasPolicyOrRoles =
                context.MethodInfo.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any(attr => !string.IsNullOrWhiteSpace(attr.Policy) || !string.IsNullOrWhiteSpace(attr.Roles)) ||
                context.MethodInfo.DeclaringType.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any(attr => !string.IsNullOrWhiteSpace(attr.Policy) || !string.IsNullOrWhiteSpace(attr.Roles));

            if (hasPolicyOrRoles)
            {
                operation.Responses.TryAdd("403", new OpenApiResponse
                {
                    Description = "Acesso negado. O usuário está autenticado, mas não tem permissão para acessar este recurso.",
                    Content = {
                        ["application/json"] = new OpenApiMediaType
                        {
                            Schema = context.SchemaGenerator.GenerateSchema(typeof(ProblemDetails), context.SchemaRepository)
                        }
                    }
                });
            }
        }
    }
}

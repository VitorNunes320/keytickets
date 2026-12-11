using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

/// <summary>
/// Appends standard RFC 7807 error responses (400, 401, 403, 500) to OpenAPI operations.
/// </summary>
public class GlobalResponsesOperationFilter : IOperationFilter
{
    /// <inheritdoc />
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        operation.Responses ??= new OpenApiResponses();

        AddJsonResponse(operation, context, "500", "Internal server error. An unexpected exception occurred.", typeof(ProblemDetails));
        AddJsonResponse(operation, context, "400", "Invalid request. One or more input fields failed validation.", typeof(ValidationProblemDetails));

        var declaringType = context.MethodInfo.DeclaringType;
        var hasAllowAnonymous = context.MethodInfo.GetCustomAttributes(true).OfType<AllowAnonymousAttribute>().Any() ||
                                (declaringType?.GetCustomAttributes(true).OfType<AllowAnonymousAttribute>().Any() ?? false);
        if (hasAllowAnonymous)
        {
            return;
        }

        var hasAuthorize = (declaringType?.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any() ?? false) ||
                           context.MethodInfo.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any();

        if (hasAuthorize)
        {
            AddJsonResponse(operation, context, "401", "Unauthorized. Missing or invalid Bearer token.", typeof(ProblemDetails));

            var hasPolicyOrRoles =
                context.MethodInfo.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any(attr => !string.IsNullOrWhiteSpace(attr.Policy) || !string.IsNullOrWhiteSpace(attr.Roles)) ||
                (declaringType?.GetCustomAttributes(true).OfType<AuthorizeAttribute>().Any(attr => !string.IsNullOrWhiteSpace(attr.Policy) || !string.IsNullOrWhiteSpace(attr.Roles)) ?? false);

            if (hasPolicyOrRoles)
            {
                AddJsonResponse(operation, context, "403", "Forbidden. Authenticated user lacks permission for this resource.", typeof(ProblemDetails));
            }
        }
    }

    private static void AddJsonResponse(OpenApiOperation operation, OperationFilterContext context, string statusCode, string description, Type schemaType)
    {
        operation.Responses.TryAdd(statusCode, new OpenApiResponse
        {
            Description = description,
            Content = new Dictionary<string, IOpenApiMediaType>
            {
                ["application/json"] = new OpenApiMediaType
                {
                    Schema = context.SchemaGenerator.GenerateSchema(schemaType, context.SchemaRepository)
                }
            }
        });
    }
}

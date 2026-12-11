using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

/// <summary>
/// Appends required role and policy badges to OpenAPI operation descriptions.
/// </summary>
public class AuthRequirementsOperationFilter : IOperationFilter
{
    /// <inheritdoc />
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        var authorizeAttrs = context.MethodInfo.GetCustomAttributes(true).OfType<AuthorizeAttribute>().ToList();
        if (context.MethodInfo.DeclaringType is not null)
        {
            authorizeAttrs.AddRange(context.MethodInfo.DeclaringType.GetCustomAttributes(true).OfType<AuthorizeAttribute>());
        }

        var tags = new List<string>();
        if (authorizeAttrs.Count > 0)
        {
            var roles = authorizeAttrs
                .Where(a => !string.IsNullOrWhiteSpace(a.Roles))
                .SelectMany(a => a.Roles!.Split(',', StringSplitOptions.RemoveEmptyEntries))
                .Select(r => r.Trim())
                .Distinct();

            var policies = authorizeAttrs
                .Where(a => !string.IsNullOrWhiteSpace(a.Policy))
                .Select(a => a.Policy!)
                .Distinct();

            tags.AddRange(roles);
            tags.AddRange(policies);
        }

        if (tags.Count > 0)
        {
            var pills = string.Join(" ", tags.Select(t =>
                $"<span style='background-color: #007bff; color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.75em; margin-right: 4px;'>{t}</span>"));
            operation.Description = "<strong>Required permissions:</strong> " + pills + "<br/><br/>" + (operation.Description ?? "");
        }
    }
}

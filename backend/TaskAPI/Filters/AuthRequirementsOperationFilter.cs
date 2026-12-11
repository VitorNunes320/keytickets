using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;
using System.Linq;

public class AuthRequirementsOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        // Busca atributos [Authorize] do método e do controller
        var authorizeAttrs = context.MethodInfo.GetCustomAttributes(true).OfType<AuthorizeAttribute>().ToList();
        authorizeAttrs.AddRange(context.MethodInfo.DeclaringType.GetCustomAttributes(true).OfType<AuthorizeAttribute>());

        var tags = new List<string>();

        if (authorizeAttrs.Any())
        {
            var roles = authorizeAttrs
                .Where(a => !string.IsNullOrWhiteSpace(a.Roles))
                .SelectMany(a => a.Roles.Split(',', StringSplitOptions.RemoveEmptyEntries))
                .Select(r => r.Trim())
                .Distinct()
                .ToList();

            var policies = authorizeAttrs
                .Where(a => !string.IsNullOrWhiteSpace(a.Policy))
                .Select(a => a.Policy)
                .Distinct()
                .ToList();

            tags.AddRange(roles);
            tags.AddRange(policies);
        }

        if (tags.Any())
        {
            // Cria os "pills" em HTML para cada permissão
            string pills = string.Join(" ", tags.Select(t =>
                $"<span style='background-color: #007bff; color: white; padding: 2px 8px; border-radius: 12px; font-size: 0.75em; margin-right: 4px;'>{t}</span>"));

            // Adiciona as pills ao final da descrição do endpoint
            operation.Description = "<strong>Permissões necessárias:</strong> " + pills + "<br/><br/>" + (operation.Description ?? "");
        }
    }
}

using AppService.Bindings;
using Data.Contexts;
using Mapster;
using MapsterMapper;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using Domain.Enums;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using Microsoft.AspNetCore.HttpOverrides;
using Repository.Bindings;
using Serilog;
using System.Text;
using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Serilog.Sinks.GoogleCloudLogging;
using AppService.Interfaces;
using AppService.Services;
using Npgsql;
using FluentValidation;

var builder = WebApplication.CreateBuilder(args);

// Remover logs de configuração desnecessários - usar apenas appsettings

// Registra todos os validadores FluentValidation
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

// Configuração do Serilog
builder.Host.UseSerilog((context, services, configuration) =>
{
    configuration
        .ReadFrom.Configuration(context.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext()
        .Enrich.WithCorrelationId()
        .Enrich.WithEnvironmentName()
        .Enrich.WithMachineName()
        .Enrich.WithProperty("ApplicationName", "KeyTicketsAPI")
        .Enrich.WithProperty("ApplicationVersion", "1.0.0");

    // Configuração do Google Cloud Logging apenas em produção
    if (context.Configuration.GetValue<bool>("GoogleCloud:LoggingEnabled"))
    {
        configuration.WriteTo.GoogleCloudLogging(new GoogleCloudLoggingSinkOptions(
            projectId: context.Configuration["GoogleCloud:ProjectId"] ?? "your-gcp-project-id",
            logName: "keytickets-api-logs",
            resourceType: "gae_app",
            serviceName: "keytickets-api",
            serviceVersion: "1.0.0"
        ));
    }
});

// Add services to the container.
builder.Services.AddControllers(options =>
{
    options.Filters.Add<CustomStatusCodeResultFilter>();
})
.AddJsonOptions(options =>
{
    options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles;
    options.JsonSerializerOptions.DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull;
    options.JsonSerializerOptions.MaxDepth = 32;
    options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter(allowIntegerValues: false));
});

builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = 25_000_000);
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(context.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new()
        { PermitLimit = 500, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new()
        { PermitLimit = 10, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    options.AddPolicy("session", context => RateLimitPartition.GetFixedWindowLimiter(
        context.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new()
        { PermitLimit = 60, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddHealthChecks();

builder.Services.AddMemoryCache(); // Adicionado para In-Memory Caching

// Connection string via ASP.NET Core configuration and environment variables.
var connectionString = builder.Configuration.GetConnectionString("Database");
if (string.IsNullOrWhiteSpace(connectionString) && !string.IsNullOrWhiteSpace(builder.Configuration["Database:Host"]))
{
    connectionString = new NpgsqlConnectionStringBuilder
    {
        Host = builder.Configuration["Database:Host"],
        Port = builder.Configuration.GetValue("Database:Port", 5432),
        Database = builder.Configuration["Database:Name"],
        Username = builder.Configuration["Database:User"],
        Password = builder.Configuration["Database:Password"]
    }.ConnectionString;
}
if (builder.Environment.IsProduction() && string.IsNullOrWhiteSpace(connectionString))
    throw new InvalidOperationException("Configure ConnectionStrings:Database.");

// Health Check do PostgreSQL
if (!string.IsNullOrEmpty(connectionString))
{
    builder.Services.AddHealthChecks().AddNpgSql(connectionString, name: "PostgreSQL DB", tags: new[] { "db", "ready" });
    builder.Services.AddDbContext<AppDbContext>(options => {
        options.UseNpgsql(connectionString, npgsqlOptions =>
            npgsqlOptions.CommandTimeout(30));
        // Configurações para debugging em desenvolvimento
        options.EnableSensitiveDataLogging(builder.Environment.IsDevelopment());
        options.EnableDetailedErrors(builder.Environment.IsDevelopment());
    });
}
else
{
    Console.WriteLine("⚠️ Serviços de banco de dados não configurados - string de conexão não disponível");
}

RepositoryBindings.Configure(builder.Services);
ServiceBindings.Configure(builder.Services);



// Mapster configuration & DI
var mapsterConfig = TypeAdapterConfig.GlobalSettings;
mapsterConfig.Scan(AppDomain.CurrentDomain.GetAssemblies());
builder.Services.AddSingleton(mapsterConfig);
builder.Services.AddScoped<IMapper, ServiceMapper>();

var jwtSettings = builder.Configuration.GetSection("Jwt");
var jwtKey = jwtSettings["Key"];
if (string.IsNullOrWhiteSpace(jwtKey) || Encoding.UTF8.GetByteCount(jwtKey) < 32)
    throw new InvalidOperationException("Jwt:Key must contain at least 32 bytes.");
if (string.IsNullOrWhiteSpace(jwtSettings["Issuer"]) || string.IsNullOrWhiteSpace(jwtSettings["Audience"]))
    throw new InvalidOperationException("Configure Jwt:Issuer and Jwt:Audience.");

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings["Issuer"],
        ValidAudience = jwtSettings["Audience"],
        ValidAlgorithms = [SecurityAlgorithms.HmacSha256],
        ClockSkew = TimeSpan.FromSeconds(30),
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
    };
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            if (!int.TryParse(context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier), out var id))
            { context.Fail("Invalid account."); return; }
            var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
            var account = await db.Accounts.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id);
            if (account is null || account.Status != AccountStatus.Active)
            { context.Fail("Inactive account."); return; }
            // Use current database roles so demotion takes effect for already-issued JWTs.
            var roles = await db.AccountRoles.Where(ar => ar.AccountId == id).Select(ar => ar.Role.Name).ToListAsync();
            var identity = (ClaimsIdentity)context.Principal!.Identity!;
            foreach (var claim in identity.FindAll(identity.RoleClaimType).ToArray()) identity.RemoveClaim(claim);
            foreach (var role in roles) identity.AddClaim(new Claim(identity.RoleClaimType, role));
        }
    };
});
builder.Services.AddAuthorization(options => options.FallbackPolicy = new AuthorizationPolicyBuilder()
    .RequireAuthenticatedUser().Build());

builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "KeyTickets API",
        Version = "v1.0",
        Description = "Enterprise helpdesk and ticket management REST API with JWT authentication, RBAC, audit history, and attachment storage.",
        Contact = new OpenApiContact
        {
            Name = "Vitor Nunes",
            Url = new Uri("https://github.com/VitorNunes320/keytickets")
        }
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme()
    {
        Name = "Authorization",
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "JWT Authorization header using the Bearer scheme.\r\n\r\n" +
                     "Enter 'Bearer' followed by a space and your access token.\r\n\r\n" +
                     "Example: \"Bearer 12345abcdef\""
    });

    c.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = []
    });

    c.OperationFilter<GlobalResponsesOperationFilter>();
    c.OperationFilter<AuthRequirementsOperationFilter>();

    var basePath = AppContext.BaseDirectory;
    var xmlFiles = Directory.GetFiles(basePath, "*.xml", SearchOption.TopDirectoryOnly);
    foreach (var xmlPath in xmlFiles)
    {
        c.IncludeXmlComments(xmlPath);
    }

    // Suporte a upload de arquivos (IFormFile)
    c.MapType<IFormFile>(() => new Microsoft.OpenApi.OpenApiSchema { Type = JsonSchemaType.String, Format = "binary" });
    
    // (Removido) c.EnableAnnotations() não disponível na versão atual do Swashbuckle
    c.DescribeAllParametersInCamelCase();
    c.UseInlineDefinitionsForEnums();
});

var allowedOrigins = builder.Configuration.GetSection("CorsOrigins").Get<string[]>() ?? [];
if (builder.Environment.IsDevelopment() && allowedOrigins.Length == 0)
    allowedOrigins = ["http://localhost:8080", "http://127.0.0.1:8080", "http://localhost:4200"];
if (allowedOrigins.Length == 0 || allowedOrigins.Any(origin =>
    !Uri.TryCreate(origin, UriKind.Absolute, out var uri) ||
    (uri.Scheme != "https" && uri.Scheme != "http") || origin != uri.GetLeftPart(UriPartial.Authority)))
    throw new InvalidOperationException("Configure explicit CorsOrigins (origins without a path).");
for (var i = 0; i < allowedOrigins.Length; i++) builder.Configuration[$"CorsOrigins:{i}"] = allowedOrigins[i];
builder.Services.AddCors(options => options.AddPolicy("AllowSpecificOrigins", policy =>
    policy.WithOrigins(allowedOrigins).AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

// Trust only explicitly configured reverse proxies (Docker network or loopback).
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 2;
    foreach (var cidr in builder.Configuration.GetSection("ReverseProxy:KnownNetworks").Get<string[]>() ?? [])
        options.KnownIPNetworks.Add(System.Net.IPNetwork.Parse(cidr));
});
builder.Services.AddProblemDetails();

var app = builder.Build();
app.UseForwardedHeaders();
app.UseExceptionHandler();
app.Use(async (context, next) =>
{
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "no-referrer";
    context.Response.Headers["X-Frame-Options"] = "DENY";
    context.Response.Headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
    if (context.Request.Path.StartsWithSegments("/api")) context.Response.Headers.CacheControl = "no-store";
    await next();
});
app.UseStaticFiles();

// Log das configurações do BigQuery na inicialização
var loggingService = app.Services.GetRequiredService<ILoggingService>();
loggingService.LogBigQueryInfo();
Log.Information("Aplicação iniciando com caminho BigQuery: {BigQueryPath}",
    loggingService.GetFullBigQueryTablePath());

app.UseRouting();
app.UseCors("AllowSpecificOrigins");
app.UseRateLimiter();
if (app.Environment.IsDevelopment() || builder.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();
    app.UseSwaggerUI(c => { c.InjectStylesheet("/swagger-styles.css"); });
}

if (builder.Configuration.GetValue<bool>("HttpsRedirection:Enabled"))
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/healthz").AllowAnonymous();
app.Services.GetRequiredService<LocalAttachmentStorage>();

// Apply existing migrations and seed roles/admin before accepting traffic.
if (!string.IsNullOrWhiteSpace(connectionString) && builder.Configuration.GetValue("Database:InitializeOnStartup", true))
{
    await using var scope = app.Services.CreateAsyncScope();
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
    var rootName = config["RootUser:Name"];
    var rootEmail = config["RootUser:Email"];
    var rootPassword = config["RootUser:Password"];
    if (string.IsNullOrWhiteSpace(rootEmail) || string.IsNullOrWhiteSpace(rootPassword))
        throw new InvalidOperationException("Configure RootUser:Email e RootUser:Password.");
    try
    {
        await db.Database.MigrateAsync();
        await db.SeedRolesAsync();
        await db.SeedAdminAsync(string.IsNullOrWhiteSpace(rootName) ? "Admin" : rootName, rootEmail, rootPassword);
    }
    catch (Exception ex)
    {
        Log.Fatal(ex, "Database initialization failed");
        throw;
    }
}

await app.RunAsync();

public partial class Program { }

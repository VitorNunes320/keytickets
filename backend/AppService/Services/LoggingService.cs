using Microsoft.Extensions.Logging;
using Serilog.Context;
using System.Diagnostics;
using AppService.Interfaces;
using Microsoft.Extensions.Configuration;

namespace AppService.Services;

public class LoggingService : ILoggingService
{
    private readonly ILogger<LoggingService> _logger;
    private readonly IConfiguration _configuration;

    // Configurações do BigQuery (para referência e uso futuro)
    private readonly string? _bigQueryDataset;
    private readonly string? _bigQueryTable;
    private readonly string? _projectId;

    public LoggingService(ILogger<LoggingService> logger, IConfiguration configuration)
    {
        _logger = logger;
        _configuration = configuration;

        // Carregar configurações do BigQuery
        _projectId = _configuration["GoogleCloud:ProjectId"];
        _bigQueryDataset = _configuration["GoogleCloud:BigQueryDataset"];
        _bigQueryTable = _configuration["GoogleCloud:BigQueryTable"];
    }

    public void LogInformation(string message, params object[] args)
    {
        _logger.LogInformation(message, args);
    }

    public void LogWarning(string message, params object[] args)
    {
        _logger.LogWarning(message, args);
    }

    public void LogError(Exception exception, string message, params object[] args)
    {
        _logger.LogError(exception, message, args);
    }

    public void LogError(string message, params object[] args)
    {
        _logger.LogError(message, args);
    }

    public void LogCritical(Exception exception, string message, params object[] args)
    {
        _logger.LogCritical(exception, message, args);
    }

    public void LogDebug(string message, params object[] args)
    {
        _logger.LogDebug(message, args);
    }

    public void LogUserAction(string userId, string action, string resource, object? additionalData = null)
    {
        using (LogContext.PushProperty("EventType", "UserAction"))
        using (LogContext.PushProperty("UserId", userId))
        using (LogContext.PushProperty("Action", action))
        using (LogContext.PushProperty("Resource", resource))
        using (LogContext.PushProperty("AdditionalData", additionalData))
        {
            _logger.LogInformation("User {UserId} performed {Action} on {Resource}", userId, action, resource);
        }
    }

    public void LogBusinessOperation(string operation, string status, object? data = null, TimeSpan? duration = null)
    {
        using (LogContext.PushProperty("EventType", "BusinessOperation"))
        using (LogContext.PushProperty("Operation", operation))
        using (LogContext.PushProperty("Status", status))
        using (LogContext.PushProperty("Duration", duration?.TotalMilliseconds))
        using (LogContext.PushProperty("Data", data))
        {
            if (duration.HasValue)
            {
                _logger.LogInformation("Business operation {Operation} completed with status {Status} in {Duration}ms",
                    operation, status, duration.Value.TotalMilliseconds);
            }
            else
            {
                _logger.LogInformation("Business operation {Operation} completed with status {Status}",
                    operation, status);
            }
        }
    }

    public void LogDatabaseOperation(string operation, string table, string status, object? parameters = null, TimeSpan? duration = null)
    {
        using (LogContext.PushProperty("EventType", "DatabaseOperation"))
        using (LogContext.PushProperty("Operation", operation))
        using (LogContext.PushProperty("Table", table))
        using (LogContext.PushProperty("Status", status))
        using (LogContext.PushProperty("Parameters", parameters))
        using (LogContext.PushProperty("Duration", duration?.TotalMilliseconds))
        {
            if (duration.HasValue)
            {
                _logger.LogInformation("Database {Operation} on {Table} completed with status {Status} in {Duration}ms",
                    operation, table, status, duration.Value.TotalMilliseconds);
            }
            else
            {
                _logger.LogInformation("Database {Operation} on {Table} completed with status {Status}",
                    operation, table, status);
            }
        }
    }

    public void LogExternalApiCall(string service, string endpoint, string method, int statusCode, TimeSpan duration, object? requestData = null, object? responseData = null)
    {
        using (LogContext.PushProperty("EventType", "ExternalApiCall"))
        using (LogContext.PushProperty("Service", service))
        using (LogContext.PushProperty("Endpoint", endpoint))
        using (LogContext.PushProperty("Method", method))
        using (LogContext.PushProperty("StatusCode", statusCode))
        using (LogContext.PushProperty("Duration", duration.TotalMilliseconds))
        using (LogContext.PushProperty("RequestData", requestData))
        using (LogContext.PushProperty("ResponseData", responseData))
        {
            if (statusCode >= 400)
            {
                _logger.LogWarning("External API call to {Service} {Endpoint} failed with status {StatusCode} in {Duration}ms",
                    service, endpoint, statusCode, duration.TotalMilliseconds);
            }
            else
            {
                _logger.LogInformation("External API call to {Service} {Endpoint} completed with status {StatusCode} in {Duration}ms",
                    service, endpoint, statusCode, duration.TotalMilliseconds);
            }
        }
    }

    public void LogSecurityEvent(string eventType, string userId, string details, string severity = "Info")
    {
        using (LogContext.PushProperty("EventType", "SecurityEvent"))
        using (LogContext.PushProperty("SecurityEventType", eventType))
        using (LogContext.PushProperty("UserId", userId))
        using (LogContext.PushProperty("Details", details))
        using (LogContext.PushProperty("Severity", severity))
        {
            switch (severity.ToLower())
            {
                case "critical":
                    _logger.LogCritical("Security event: {EventType} for user {UserId} - {Details}", eventType, userId, details);
                    break;
                case "error":
                    _logger.LogError("Security event: {EventType} for user {UserId} - {Details}", eventType, userId, details);
                    break;
                case "warning":
                    _logger.LogWarning("Security event: {EventType} for user {UserId} - {Details}", eventType, userId, details);
                    break;
                default:
                    _logger.LogInformation("Security event: {EventType} for user {UserId} - {Details}", eventType, userId, details);
                    break;
            }
        }
    }

    // Métodos utilitários para BigQuery
    public string? GetBigQueryDataset() => _bigQueryDataset;
    public string? GetBigQueryTable() => _bigQueryTable;
    public string? GetProjectId() => _projectId;

    public string GetFullBigQueryTablePath()
    {
        if (string.IsNullOrEmpty(_projectId) || string.IsNullOrEmpty(_bigQueryDataset) || string.IsNullOrEmpty(_bigQueryTable))
        {
            return "Configurações do BigQuery não definidas";
        }
        return $"{_projectId}.{_bigQueryDataset}.{_bigQueryTable}";
    }

    public void LogBigQueryInfo()
    {
        _logger.LogInformation("BigQuery Configuration: Project={ProjectId}, Dataset={Dataset}, Table={Table}",
            _projectId, _bigQueryDataset, _bigQueryTable);
    }
}

namespace AppService.Interfaces;

public interface ILoggingService
{
    void LogInformation(string message, params object[] args);
    void LogWarning(string message, params object[] args);
    void LogError(System.Exception exception, string message, params object[] args);
    void LogError(string message, params object[] args);
    void LogCritical(System.Exception exception, string message, params object[] args);
    void LogDebug(string message, params object[] args);

    // Métodos específicos para operações de negócio
    void LogUserAction(string userId, string action, string resource, object? additionalData = null);
    void LogBusinessOperation(string operation, string status, object? data = null, System.TimeSpan? duration = null);
    void LogDatabaseOperation(string operation, string table, string status, object? parameters = null, System.TimeSpan? duration = null);
    void LogExternalApiCall(string service, string endpoint, string method, int statusCode, System.TimeSpan duration, object? requestData = null, object? responseData = null);
    void LogSecurityEvent(string eventType, string userId, string details, string severity = "Info");

    // Métodos utilitários para BigQuery
    string? GetBigQueryDataset();
    string? GetBigQueryTable();
    string? GetProjectId();
    string GetFullBigQueryTablePath();
    void LogBigQueryInfo();
}

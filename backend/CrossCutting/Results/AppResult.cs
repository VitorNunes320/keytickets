using CrossCutting.Resources;

namespace CrossCutting.Results
{
    /// <summary>
    /// Generic operation result wrapper
    /// </summary>
    /// <typeparam name="T">Payload type</typeparam>
    public class AppResult<T>
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public T? Data { get; set; }
        public List<string> Errors { get; set; } = new();

        public static AppResult<T> Ok(T data, string? message = null) =>
            new() { Success = true, Data = data, Message = message };

        public static AppResult<T> Fail(string message, List<string>? errors = null) =>
            new() { Success = false, Message = message, Errors = errors ?? new() };

        public static AppResult<T> Fail(List<string>? errors = null) =>
            new() { Success = false, Message = Messages.ValidacaoFalhou, Errors = errors ?? new() };
    }
}

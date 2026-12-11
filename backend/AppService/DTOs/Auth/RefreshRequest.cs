namespace AppService.DTOs.Auth
{
    /// <summary>
    /// Request body para renovação de tokens JWT.
    /// </summary>
    public class RefreshRequest
    {
        /// <summary>
        /// Refresh token emitido anteriormente.
        /// </summary>
        public string RefreshToken { get; set; } = string.Empty;
    }
}

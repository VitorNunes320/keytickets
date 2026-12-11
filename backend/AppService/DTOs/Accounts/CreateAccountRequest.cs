namespace AppService.DTOs.Accounts
{
    /// <summary>
    /// Request payload to create a new account/user.
    /// </summary>
    public class CreateAccountRequest
    {
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.StringLength(100, MinimumLength = 1)]
        public string Name { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.EmailAddress, System.ComponentModel.DataAnnotations.MaxLength(254)]
        public string Email { get; set; } = string.Empty;
        [System.ComponentModel.DataAnnotations.Required, System.ComponentModel.DataAnnotations.StringLength(128, MinimumLength = 12)]
        public string Password { get; set; } = string.Empty;
        /// <summary>
        /// If true user will receive admin role; otherwise regular user (usuario).
        /// </summary>
        public bool IsAdmin { get; set; }
    }
}

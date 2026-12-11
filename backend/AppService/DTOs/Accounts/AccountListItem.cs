using Domain.Enums;

namespace AppService.DTOs.Accounts
{
    /// <summary>
    /// Lightweight projection of an account for list/autocomplete usage.
    /// </summary>
    public class AccountListItem
    {
        /// <summary>
        /// Account identifier.
        /// </summary>
        public int Id { get; set; }

        /// <summary>
        /// Display name of the account.
        /// </summary>
        public string? Name { get; set; }

        /// <summary>
        /// Email address of the account.
        /// </summary>
        public string? Email { get; set; }

        /// <summary>
        /// Current status of the account.
        /// </summary>
        public AccountStatus Status { get; set; }

        /// <summary>
        /// Indicates if the account has an admin role.
        /// </summary>
        public bool IsAdmin { get; set; }

        /// <summary>
        /// Creation timestamp (UTC).
        /// </summary>
        public DateTime CreatedAt { get; set; }
    }
}

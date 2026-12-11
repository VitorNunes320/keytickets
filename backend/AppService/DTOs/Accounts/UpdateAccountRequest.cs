namespace AppService.DTOs.Accounts
{
    /// <summary>
    /// Partial update for an account. Null means keep existing.
    /// </summary>
    public class UpdateAccountRequest
    {
        /// <summary>New display name (optional).</summary>
        [System.ComponentModel.DataAnnotations.StringLength(100, MinimumLength = 1)]
        public string? Name { get; set; }
        /// <summary>Status can be active|inactive|deleted (mapped internally).</summary>
        [System.ComponentModel.DataAnnotations.RegularExpression("^(active|inactive|disabled|deleted)$")]
        public string? Status { get; set; }
        /// <summary>Optional admin toggle. If provided true => ensure admin role; false => remove admin role.</summary>
        public bool? IsAdmin { get; set; }
    }
}

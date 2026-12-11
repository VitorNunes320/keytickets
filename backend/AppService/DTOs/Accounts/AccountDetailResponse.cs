namespace AppService.DTOs.Accounts
{
    /// <summary>
    /// Detailed account representation for view / edit screens.
    /// </summary>
    public class AccountDetailResponse
    {
        /// <summary>Account identifier.</summary>
        public int Id { get; set; }
        /// <summary>Display name.</summary>
        public string Name { get; set; } = string.Empty;
        /// <summary>Email address.</summary>
        public string Email { get; set; } = string.Empty;
        /// <summary>current status (Active/Disabled/Deleted) as string.</summary>
        public string Status { get; set; } = string.Empty;
        /// <summary>True if user holds admin role.</summary>
        public bool IsAdmin { get; set; }
        /// <summary>Creation timestamp (UTC).</summary>
        public DateTime CreatedAt { get; set; }
        /// <summary>Recent ticket related actions performed by this user.</summary>
        public List<AccountHistoryItem> History { get; set; } = new();
    }
}

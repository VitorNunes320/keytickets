namespace AppService.DTOs.Accounts
{
    /// <summary>
    /// Request parameters for listing accounts (users) with pagination and optional filters.
    /// </summary>
    public class AccountListRequest
    {
        public string? Search { get; set; }
        public string? Status { get; set; } = "active"; // active | inactive | deleted | all
        public string? Role { get; set; } = "all"; // admin | customer | all
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 20;
    }
}

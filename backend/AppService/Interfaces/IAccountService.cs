using AppService.DTOs.Accounts;
using AppService.DTOs.Common;
using CrossCutting.Results;

namespace AppService.Interfaces
{
    /// <summary>
    /// Service abstraction for account (user) operations.
    /// </summary>
    public interface IAccountService
    {
        /// <summary>
        /// Returns paginated list of accounts with optional filters.
        /// </summary>
        /// <param name="request">Listing parameters (search, status, role, paging)</param>
        Task<AppResult<PagedResult<AccountListItem>>> ListAsync(AccountListRequest request);

        /// <summary>Create a new account (assign admin role if requested).</summary>
        Task<AppResult<AccountDetailResponse>> CreateAsync(CreateAccountRequest request);

        /// <summary>Returns detailed info about an account.</summary>
        Task<AppResult<AccountDetailResponse>> GetAsync(int id);

        /// <summary>Updates mutable fields (name, status, admin flag).</summary>
        Task<AppResult<AccountDetailResponse>> UpdateAsync(int id, UpdateAccountRequest request);

        /// <summary>
        /// Returns paginated ticket history for an account.
        /// </summary>
    Task<AppResult<PagedResult<AccountHistoryItem>>> GetHistoryPagedAsync(int id, int page = 1, int pageSize = 10, string? action = null, DateTime? from = null, DateTime? to = null);
    }
}

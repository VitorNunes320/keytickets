using System;

namespace Domain.Entities
{
    /// <summary>
    /// Audit trail entry for changes performed on an Account.
    /// </summary>
    public class AccountHistory
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public int AccountId { get; set; }
        public Account? Account { get; set; }
        /// <summary>High level action: created | updated | role-changed | status-changed</summary>
        public string Action { get; set; } = string.Empty;
        /// <summary>Name of the field changed (if applicable)</summary>
        public string? Field { get; set; }
        public string? OldValue { get; set; }
        public string? NewValue { get; set; }
        /// <summary>Optional human readable description.</summary>
        public string Description { get; set; } = string.Empty;
        public int PerformedByAccountId { get; set; }
        public Account? PerformedByAccount { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}

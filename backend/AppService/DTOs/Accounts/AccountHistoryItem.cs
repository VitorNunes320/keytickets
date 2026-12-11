namespace AppService.DTOs.Accounts
{
	/// <summary>
	/// Represents a single ticket action performed by the user, shown in user details.
	/// </summary>
	public class AccountHistoryItem
	{
		/// <summary>Ticket unique identifier.</summary>
		public Guid TicketId { get; set; }
		/// <summary>Human readable ticket code if available.</summary>
		public string? TicketCode { get; set; }
		/// <summary>Current ticket title (snapshot at fetch time).</summary>
		public string? TicketTitle { get; set; }
		/// <summary>Current ticket status (Open/InProgress/Resolved/Closed...).</summary>
		public string? TicketStatus { get; set; }
		/// <summary>Current ticket priority (Low/Medium/High/Urgent).</summary>
		public string? TicketPriority { get; set; }
		/// <summary>Action type (Created, StatusChanged, Assigned, etc.).</summary>
		public string Action { get; set; } = string.Empty;
	/// <summary>Localized / user friendly label of action.</summary>
	public string ActionLabel { get; set; } = string.Empty;
		/// <summary>Short description of what happened.</summary>
		public string Description { get; set; } = string.Empty;
		/// <summary>UTC timestamp.</summary>
		public DateTime CreatedAt { get; set; }
	}
}

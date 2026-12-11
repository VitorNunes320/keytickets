using System.Collections.Generic;

namespace AppService.DTOs.Tickets
{
    /// <summary>
    /// Dashboard summary with global counts, recent tickets, assigned tickets and last 7 day series.
    /// </summary>
    public class TicketDashboardSummary
    {
        /// <summary>Total tickets.</summary>
        public int Total { get; set; }
        /// <summary>Open tickets count.</summary>
        public int Open { get; set; }
        /// <summary>In progress tickets count.</summary>
        public int InProgress { get; set; }
        /// <summary>Resolved tickets count.</summary>
        public int Resolved { get; set; }
        /// <summary>Closed tickets count.</summary>
        public int Closed { get; set; }

        /// <summary>Low priority count.</summary>
        public int Low { get; set; }
        /// <summary>Medium priority count.</summary>
        public int Medium { get; set; }
        /// <summary>High priority count.</summary>
        public int High { get; set; }
        /// <summary>Urgent priority count.</summary>
        public int Urgent { get; set; }

        /// <summary>Recently created tickets.</summary>
        public List<RecentTicketItem> Recent { get; set; } = new();
        /// <summary>Tickets assigned to the current user.</summary>
        public List<RecentTicketItem> Assigned { get; set; } = new();
        /// <summary>Tickets created per day in the last 7 days.</summary>
        public List<DailyCountItem> Last7Days { get; set; } = new();
    }

    /// <summary>
    /// Lightweight ticket list item for dashboard sections.
    /// </summary>
    public class RecentTicketItem
    {
        /// <summary>Ticket id.</summary>
        public Guid Id { get; set; }
        /// <summary>Ticket code.</summary>
        public string Code { get; set; } = string.Empty;
        /// <summary>Ticket title.</summary>
        public string Title { get; set; } = string.Empty;
        /// <summary>Status string.</summary>
        public string Status { get; set; } = string.Empty;
        /// <summary>Priority string.</summary>
        public string Priority { get; set; } = string.Empty;
        /// <summary>Creation timestamp (UTC).</summary>
        public DateTime CreatedAt { get; set; }
    }

    /// <summary>
    /// Daily aggregate count item.
    /// </summary>
    public class DailyCountItem
    {
        /// <summary>ISO date (yyyy-MM-dd).</summary>
        public string Date { get; set; } = string.Empty; // ISO date (yyyy-MM-dd)
        /// <summary>Count of tickets created on that date.</summary>
        public int Count { get; set; }
    }
}
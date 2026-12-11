using System;
using Domain.Enums;

namespace AppService.DTOs.Tickets
{
    /// <summary>
    /// Request parameters for listing ticket history entries.
    /// </summary>
    public class HistoryListRequest
    {
        /// <summary>Page number (1-based)</summary>
        public int Page { get; set; } = 1;
        /// <summary>Page size (default 20)</summary>
        public int PageSize { get; set; } = 20;
        /// <summary>Free text search (matches description)</summary>
        public string? Search { get; set; }
        /// <summary>Filter by action type</summary>
        public TicketHistoryAction? Action { get; set; }
        /// <summary>Filter by a specific ticket</summary>
        public Guid? TicketId { get; set; }
        /// <summary>Period shortcut: today|week|month|all</summary>
        public string? Period { get; set; }
        /// <summary>Custom period start (UTC)</summary>
        public DateTime? From { get; set; }
        /// <summary>Custom period end (UTC)</summary>
        public DateTime? To { get; set; }
    }
}

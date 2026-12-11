using System.Collections.Generic;

namespace AppService.DTOs.Tickets
{
    public class CategorySearchResult
    {
        public IEnumerable<TicketCategoryResponse> Items { get; set; } = new List<TicketCategoryResponse>();
        public int Page { get; set; }
        public int PageSize { get; set; }
        public int Total { get; set; }
    }
}

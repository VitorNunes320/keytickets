namespace AppService.DTOs.Common
{
    public class PagedResult<T>
    {
        /// <summary>
        /// The items of the paged result
        /// </summary>
        public List<T> Items { get; set; } = new List<T>();

        /// <summary>
        /// The total of the paged result
        /// </summary>
        public int Total { get; set; }

        /// <summary>
        /// The page of the paged result
        /// </summary>
        public int Page { get; set; }

        /// <summary>
        /// The page size of the paged result
        /// </summary>
        public int PageSize { get; set; }

        public PagedResult(List<T> items, int total, int page, int pageSize)
        {
            Items = items;
            Total = total;
            Page = page;
            PageSize = pageSize;
        }
    }
}

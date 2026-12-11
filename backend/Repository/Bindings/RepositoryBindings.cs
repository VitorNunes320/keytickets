using Microsoft.Extensions.DependencyInjection;
using Repository.Interfaces;
using Repository.Repositories;

namespace Repository.Bindings
{
    public class RepositoryBindings
    {
        public static void Configure(IServiceCollection services)
        {
            services.AddTransient<IAccountRepository, AccountRepository>();
            services.AddTransient<IRefreshTokenRepository, RefreshTokenRepository>();
            services.AddTransient<IRoleRepository, RoleRepository>();
            services.AddTransient<ITicketRepository, TicketRepository>();
            services.AddTransient<ITicketCategoryRepository, TicketCategoryRepository>();
            services.AddTransient<ITicketHistoryRepository, TicketHistoryRepository>();
            services.AddTransient<IAccountHistoryRepository, AccountHistoryRepository>();
        }
    }
}

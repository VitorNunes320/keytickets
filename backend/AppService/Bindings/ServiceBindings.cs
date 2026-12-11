using AppService.Interfaces;
using AppService.Services;
using Microsoft.Extensions.DependencyInjection;

namespace AppService.Bindings
{
    /// <summary>
    /// Registers application service layer dependencies.
    /// </summary>
    public class ServiceBindings
    {
        /// <summary>
        /// Configure DI registrations for services.
        /// </summary>
        public static void Configure(IServiceCollection services)
        {
            services.AddTransient<IAuthService, AuthService>();
            services.AddTransient<ILoggingService, LoggingService>();
            services.AddTransient<ITokenService, TokenService>();
            services.AddTransient<ITicketService, TicketService>();
            services.AddTransient<ITicketCategoryService, TicketCategoryService>();
            services.AddTransient<ITicketHistoryService, TicketHistoryService>();
            services.AddTransient<IAccountService, AccountService>(); // constructor will resolve ITicketHistoryRepository automatically
            services.AddSingleton<LocalAttachmentStorage>();
            services.AddSingleton<AttachmentLinks>();
            services.AddSingleton(TimeProvider.System);
            services.AddTransient<ITicketAttachmentService, TicketAttachmentService>();
        }
    }
}

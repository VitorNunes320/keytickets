using Microsoft.EntityFrameworkCore;

namespace Data.Mappings
{
    public static class MappingsRegistration
    {
        public static void RegisterAll(ModelBuilder modelBuilder)
        {
            modelBuilder.ApplyConfiguration(new AccountMap());
            modelBuilder.ApplyConfiguration(new AccountRoleMap());
            modelBuilder.ApplyConfiguration(new RefreshTokenMap());
            modelBuilder.ApplyConfiguration(new RoleMap());
            modelBuilder.ApplyConfiguration(new TicketMap());
            modelBuilder.ApplyConfiguration(new TicketCategoryMap());
            modelBuilder.ApplyConfiguration(new TicketHistoryMap());
            modelBuilder.ApplyConfiguration(new AccountHistoryMap());
        }
    }
}

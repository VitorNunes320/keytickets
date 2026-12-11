using Microsoft.EntityFrameworkCore;
using Domain.Entities;
using CrossCutting.Security;
using System.Security.Cryptography;
using Domain.Enums;
using Data.Mappings;

namespace Data.Contexts
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public AppDbContext() { }

        public DbSet<Account> Accounts { get; set; }
        public DbSet<Role> Roles { get; set; }
        public DbSet<AccountRole> AccountRoles { get; set; }
        public DbSet<RefreshToken> RefreshTokens { get; set; }
    public DbSet<Ticket> Tickets { get; set; }
    public DbSet<TicketCategory> TicketCategories { get; set; }
    public DbSet<TicketHistory> TicketHistories { get; set; }
    public DbSet<TicketAttachment> TicketAttachments { get; set; }
        public DbSet<AccountHistory> AccountHistories { get; set; }

        /// <summary>
        /// Add configurations to the model
        /// </summary>
        /// <param name="modelBuilder">Model builder</param>
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            
            MappingsRegistration.RegisterAll(modelBuilder);
        }

        /// <summary>
        /// Configure the database connection
        /// </summary>
        /// <param name="optionsBuilder">Options builder</param>
        protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
        {
            if (!optionsBuilder.IsConfigured)
            {
                var connectionString = Environment.GetEnvironmentVariable("ConnectionStrings__Database");
                if (string.IsNullOrWhiteSpace(connectionString))
                    throw new InvalidOperationException("Configure ConnectionStrings__Database.");
                optionsBuilder.UseNpgsql(connectionString);
            }
        }

        /// <summary>
        /// Add all default data to the database
        /// </summary>
        /// <param name="name">Name</param>
        /// <param name="email">Email</param>
        /// <param name="password">Password</param>
        public async Task SeedAdminAsync(string name, string email, string password)
        {
            // Check if the admin role exists
            var adminRole = await Roles.FirstOrDefaultAsync(r => r.Name == "admin");
            if (adminRole == null)
            {
                adminRole = new Role { Name = "admin" };
                Roles.Add(adminRole);
                await SaveChangesAsync();
            }

            // Check if the root user exists
            var admin = await Accounts.FirstOrDefaultAsync(a => a.Email == email);
            if (admin == null)
            {
                // Generate random salt
                var saltBytes = new byte[16];
                using (var rng = RandomNumberGenerator.Create())
                {
                    rng.GetBytes(saltBytes);
                }
                var salt = Convert.ToBase64String(saltBytes);
                // Generate password hash
                var passwordHash = SHA2.GenerateHash(password, salt);
                admin = new Account
                {
                    Name = name,
                    Email = email,
                    Password = passwordHash,
                    Salt = salt,
                    Status = AccountStatus.Active,
                    AccountRoles = new List<AccountRole>()
                };
                Accounts.Add(admin);
                await SaveChangesAsync();
            }

            // Ensure that the root user has the admin role
            var hasAdminRole = await AccountRoles.AnyAsync(ar => ar.AccountId == admin.Id && ar.RoleId == adminRole.Id);
            if (!hasAdminRole)
            {
                AccountRoles.Add(new AccountRole { AccountId = admin.Id, RoleId = adminRole.Id });
                await SaveChangesAsync();
            }
        }

        /// <summary>
        /// Add all default roles to the database
        /// </summary>
        public async Task SeedRolesAsync()
        {
            var roles = new[] { "admin" };
            foreach (var roleName in roles)
            {
                if (!await Roles.AnyAsync(r => r.Name == roleName))
                {
                    Roles.Add(new Role { Name = roleName });
                }
            }
            await SaveChangesAsync();
        }
    }
} 
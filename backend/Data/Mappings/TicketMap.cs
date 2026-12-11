using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Data.Mappings
{
    public class TicketMap : IEntityTypeConfiguration<Ticket>
    {
        public void Configure(EntityTypeBuilder<Ticket> builder)
        {
            builder.ToTable("Tickets");
            builder.HasKey(t => t.Id);
            builder.Property(t => t.Title).IsRequired().HasMaxLength(120);
            builder.Property(t => t.Description).IsRequired().HasMaxLength(5000);
            builder.Property(t => t.Priority).IsRequired();
            builder.Property(t => t.Status).IsRequired();
            builder.Property(t => t.Code).IsRequired().HasMaxLength(10);
            builder.Property(t => t.CreatedAt).IsRequired();
            builder.Property(t => t.DeletedAt);
            builder.HasIndex(t => t.Code).IsUnique();
            builder.HasOne(t => t.Category)
                   .WithMany(c => c.Tickets)
                   .HasForeignKey(t => t.CategoryId)
                   .OnDelete(DeleteBehavior.SetNull);
            builder.HasOne(t => t.CreatedByAccount)
                   .WithMany()
                   .HasForeignKey(t => t.CreatedByAccountId)
                   .OnDelete(DeleteBehavior.Restrict);

         builder.HasOne(t => t.AssignedToAccount)
             .WithMany()
             .HasForeignKey(t => t.AssignedToAccountId)
             .OnDelete(DeleteBehavior.SetNull);
        }
    }
}

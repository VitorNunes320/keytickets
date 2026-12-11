using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Data.Mappings
{
    public class TicketHistoryMap : IEntityTypeConfiguration<TicketHistory>
    {
        public void Configure(EntityTypeBuilder<TicketHistory> builder)
        {
            builder.ToTable("ticket_histories");
            builder.HasKey(x => x.Id);

            builder.Property(x => x.Description).HasMaxLength(1000).IsRequired();
            builder.Property(x => x.OldValue).HasMaxLength(500);
            builder.Property(x => x.NewValue).HasMaxLength(500);
            builder.Property(x => x.Action).IsRequired();
            builder.Property(x => x.CreatedAt).IsRequired();

            builder.HasIndex(x => x.TicketId);
            builder.HasIndex(x => x.CreatedAt);
            builder.HasIndex(x => new { x.TicketId, x.CreatedAt });

            builder.HasOne(x => x.Ticket)
                   .WithMany() // podemos evoluir para ICollection<TicketHistory> se desejarmos
                   .HasForeignKey(x => x.TicketId)
                   .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne(x => x.CreatedByAccount)
                   .WithMany()
                   .HasForeignKey(x => x.CreatedByAccountId)
                   .OnDelete(DeleteBehavior.Restrict);
        }
    }
}

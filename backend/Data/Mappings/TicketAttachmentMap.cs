using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Data.Mappings
{
    public class TicketAttachmentMap : IEntityTypeConfiguration<TicketAttachment>
    {
        public void Configure(EntityTypeBuilder<TicketAttachment> builder)
        {
            builder.ToTable("TicketAttachments");
            builder.HasKey(a => a.Id);
            builder.Property(a => a.FileName).IsRequired().HasMaxLength(255);
            builder.Property(a => a.Extension).IsRequired().HasMaxLength(20);
            builder.Property(a => a.ContentType).IsRequired().HasMaxLength(120);
            builder.Property(a => a.StoragePath).IsRequired();
            builder.Property(a => a.Size).IsRequired();
            builder.Property(a => a.CreatedAt).IsRequired();
            builder.HasIndex(a => a.TicketId);
            builder.HasOne(a => a.Ticket)
                .WithMany()
                .HasForeignKey(a => a.TicketId)
                .OnDelete(DeleteBehavior.Cascade);
        }
    }
}

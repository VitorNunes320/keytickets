using Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Data.Mappings
{
    public class AccountHistoryMap : IEntityTypeConfiguration<AccountHistory>
    {
        public void Configure(EntityTypeBuilder<AccountHistory> builder)
        {
            builder.ToTable("account_histories");

            builder.HasKey(a => a.Id);
            builder.Property(a => a.Id)
                .HasColumnName("id")
                .IsRequired();

            builder.Property(a => a.AccountId)
                .HasColumnName("account_id")
                .IsRequired();

            builder.Property(a => a.Action)
                .HasColumnName("action")
                .HasMaxLength(50)
                .IsRequired();

            builder.Property(a => a.Field)
                .HasColumnName("field")
                .HasMaxLength(100);

            builder.Property(a => a.OldValue)
                .HasColumnName("old_value");

            builder.Property(a => a.NewValue)
                .HasColumnName("new_value");

            builder.Property(a => a.Description)
                .HasColumnName("description")
                .HasMaxLength(500);

            builder.Property(a => a.PerformedByAccountId)
                .HasColumnName("performed_by_account_id")
                .IsRequired();

            builder.Property(a => a.CreatedAt)
                .HasColumnName("created_at")
                .IsRequired();

            builder.HasOne(a => a.Account)
                .WithMany()
                .HasForeignKey(a => a.AccountId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.HasOne(a => a.PerformedByAccount)
                .WithMany()
                .HasForeignKey(a => a.PerformedByAccountId)
                .OnDelete(DeleteBehavior.Restrict);
        }
    }
}

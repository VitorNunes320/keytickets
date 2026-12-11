using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Data.Migrations
{
    /// <inheritdoc />
    public partial class AddTicketCode : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Code",
                table: "Tickets",
                type: "character varying(10)",
                maxLength: 10,
                nullable: false,
                defaultValue: "");

            // Populate existing rows with temporary unique codes (prefix MIG- + random)
            // Using SQL for bulk update; uniqueness enforced by random uuid fragment
            migrationBuilder.Sql(@"
                UPDATE ""Tickets"" SET ""Code"" = 'MIG-' || SUBSTRING(REPLACE(gen_random_uuid()::text, '-', '') FROM 1 FOR 5)
                WHERE ""Code"" = '' OR ""Code"" IS NULL;
            ");

            migrationBuilder.CreateIndex(
                name: "IX_Tickets_Code",
                table: "Tickets",
                column: "Code",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Tickets_Code",
                table: "Tickets");

            migrationBuilder.DropColumn(
                name: "Code",
                table: "Tickets");
        }
    }
}

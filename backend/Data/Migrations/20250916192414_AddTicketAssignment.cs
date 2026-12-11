using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Data.Migrations
{
    /// <inheritdoc />
    public partial class AddTicketAssignment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AssignedToAccountId",
                table: "Tickets",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Tickets_AssignedToAccountId",
                table: "Tickets",
                column: "AssignedToAccountId");

            migrationBuilder.AddForeignKey(
                name: "FK_Tickets_accounts_AssignedToAccountId",
                table: "Tickets",
                column: "AssignedToAccountId",
                principalTable: "accounts",
                principalColumn: "id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Tickets_accounts_AssignedToAccountId",
                table: "Tickets");

            migrationBuilder.DropIndex(
                name: "IX_Tickets_AssignedToAccountId",
                table: "Tickets");

            migrationBuilder.DropColumn(
                name: "AssignedToAccountId",
                table: "Tickets");
        }
    }
}

using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Data.Migrations
{
    /// <inheritdoc />
    public partial class HardenRefreshTokens : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Revoke and erase plaintext refresh tokens left by previous versions.
            migrationBuilder.Sql("UPDATE refresh_tokens SET token = 'revoked-legacy:' || id::text, revoked_at = COALESCE(revoked_at, CURRENT_TIMESTAMP) WHERE token NOT LIKE 'sha256:%';");
            migrationBuilder.CreateIndex(
                name: "IX_refresh_tokens_token",
                table: "refresh_tokens",
                column: "token",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_refresh_tokens_token",
                table: "refresh_tokens");
        }
    }
}

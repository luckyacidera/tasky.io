using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Tasky.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ChecklistCompletionOwnership : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "CompletedAt",
                table: "ChecklistItems",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CompletedById",
                table: "ChecklistItems",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "CompletedByName",
                table: "ChecklistItems",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Version",
                table: "ChecklistItems",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateIndex(
                name: "IX_ChecklistItems_CompletedById",
                table: "ChecklistItems",
                column: "CompletedById");

            migrationBuilder.AddForeignKey(
                name: "FK_ChecklistItems_AspNetUsers_CompletedById",
                table: "ChecklistItems",
                column: "CompletedById",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ChecklistItems_AspNetUsers_CompletedById",
                table: "ChecklistItems");

            migrationBuilder.DropIndex(
                name: "IX_ChecklistItems_CompletedById",
                table: "ChecklistItems");

            migrationBuilder.DropColumn(
                name: "CompletedAt",
                table: "ChecklistItems");

            migrationBuilder.DropColumn(
                name: "CompletedById",
                table: "ChecklistItems");

            migrationBuilder.DropColumn(
                name: "CompletedByName",
                table: "ChecklistItems");

            migrationBuilder.DropColumn(
                name: "Version",
                table: "ChecklistItems");
        }
    }
}

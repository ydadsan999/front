using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Migrations
{
    /// <inheritdoc />
    public partial class AddShowInFilterToDepartment : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.UpdateData(
                table: "DepartmentGroups",
                keyColumn: "Id",
                keyValue: 1,
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(8577));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 1,
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(7687));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 2,
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(7822));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 3,
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(7823));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 4,
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(7824));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 5,
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(7825));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 6,
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(7826));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90001",
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(1557));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90002",
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(1684));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90003",
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(1686));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90004",
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(1688));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90005",
                column: "CreatedAt",
                value: new DateTime(2026, 3, 2, 2, 5, 54, 108, DateTimeKind.Utc).AddTicks(1689));
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.UpdateData(
                table: "DepartmentGroups",
                keyColumn: "Id",
                keyValue: 1,
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(4028));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 1,
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3393));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 2,
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3516));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 3,
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3517));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 4,
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3518));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 5,
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3519));

            migrationBuilder.UpdateData(
                table: "Departments",
                keyColumn: "Id",
                keyValue: 6,
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3520));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90001",
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8732));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90002",
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8856));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90003",
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8857));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90004",
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8859));

            migrationBuilder.UpdateData(
                table: "Users",
                keyColumn: "Id",
                keyValue: "90005",
                column: "CreatedAt",
                value: new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8860));
        }
    }
}

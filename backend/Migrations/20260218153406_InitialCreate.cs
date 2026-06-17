using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace API.Migrations
{
    /// <inheritdoc />
    public partial class InitialCreate : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CurrentStatuses",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ItemId = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PartNumber = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    CurrentLocation = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Department = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    LastEmployeeId = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    LastUpdated = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CurrentStatuses", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "DepartmentGroups",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    GroupName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Departments = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DepartmentGroups", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Departments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Description = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Departments", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Transactions",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Timestamp = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EmployeeId = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Location = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ItemId = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PartNumber = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Department = table.Column<string>(type: "nvarchar(max)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Transactions", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Users",
                columns: table => new
                {
                    Id = table.Column<string>(type: "nvarchar(450)", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Role = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Department = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    ViewAccess = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    PasswordHash = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Users", x => x.Id);
                });

            migrationBuilder.InsertData(
                table: "DepartmentGroups",
                columns: new[] { "Id", "CreatedAt", "Departments", "GroupName" },
                values: new object[] { 1, new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(4028), "[\"AnP BAI\",\"AnP M\\u0026I\"]", "AnP-All" });

            migrationBuilder.InsertData(
                table: "Departments",
                columns: new[] { "Id", "CreatedAt", "Description", "Name" },
                values: new object[,]
                {
                    { 1, new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3393), "", "PIM" },
                    { 2, new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3516), "", "AnP BAI" },
                    { 3, new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3517), "", "AnP M&I" },
                    { 4, new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3518), "", "DC" },
                    { 5, new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3519), "", "Engineer" },
                    { 6, new DateTime(2026, 2, 18, 15, 34, 5, 501, DateTimeKind.Utc).AddTicks(3520), "", "PPIC" }
                });

            migrationBuilder.InsertData(
                table: "Users",
                columns: new[] { "Id", "CreatedAt", "Department", "IsActive", "Name", "PasswordHash", "Role", "UpdatedAt", "ViewAccess" },
                values: new object[,]
                {
                    { "90001", new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8732), "PIM", true, "John Admin", "1234", "Admin", null, "all" },
                    { "90002", new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8856), "AnP BAI", true, "Sarah Supervisor", "1234", "Prod Lead", null, "AnP-All" },
                    { "90003", new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8857), "AnP BAI", true, "Mike Planner", "1234", "PPIC", null, "AnP-All" },
                    { "90004", new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8859), "PIM", true, "Tom Operator", null, "Operator", null, "own" },
                    { "90005", new DateTime(2026, 2, 18, 15, 34, 5, 500, DateTimeKind.Utc).AddTicks(8860), "AnP BAI", true, "Lisa Operator", null, "Operator", null, "own" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CurrentStatuses");

            migrationBuilder.DropTable(
                name: "DepartmentGroups");

            migrationBuilder.DropTable(
                name: "Departments");

            migrationBuilder.DropTable(
                name: "Transactions");

            migrationBuilder.DropTable(
                name: "Users");
        }
    }
}

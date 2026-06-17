using Microsoft.EntityFrameworkCore;
using FrontlineInventory.API.Models;

namespace FrontlineInventory.API.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<User> Users { get; set; }
        public DbSet<Department> Departments { get; set; }
        public DbSet<DepartmentGroup> DepartmentGroups { get; set; }
        public DbSet<CurrentStatus> CurrentStatuses { get; set; }
        public DbSet<Transaction> Transactions { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // User - Primary Key is string (Employee ID)
            modelBuilder.Entity<User>()
                .HasKey(u => u.Id);

            // DepartmentGroup - Store departments as JSON
            modelBuilder.Entity<DepartmentGroup>()
                .Property(g => g.Departments)
                .HasConversion(
                    v => System.Text.Json.JsonSerializer.Serialize(v, (System.Text.Json.JsonSerializerOptions)null),
                    v => System.Text.Json.JsonSerializer.Deserialize<List<string>>(v, (System.Text.Json.JsonSerializerOptions)null)
                )
    .Metadata.SetValueComparer(
        new Microsoft.EntityFrameworkCore.ChangeTracking.ValueComparer<List<string>>(
            (c1, c2) => c1.SequenceEqual(c2),
            c => c.Aggregate(0, (a, v) => HashCode.Combine(a, v.GetHashCode())),
            c => c.ToList()
        )
    );

            // Seed initial data
            modelBuilder.Entity<User>().HasData(
                new User
                {
                    Id = "90001",
                    Name = "John Admin",
                    Role = "Admin",
                    Department = "PIM",
                    ViewAccess = "all",
                    PasswordHash = "1234",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "90002",
                    Name = "Sarah Supervisor",
                    Role = "Prod Lead",
                    Department = "AnP BAI",
                    ViewAccess = "AnP-All",
                    PasswordHash = "1234",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "90003",
                    Name = "Mike Planner",
                    Role = "PPIC",
                    Department = "AnP BAI",
                    ViewAccess = "AnP-All",
                    PasswordHash = "1234",
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "90004",
                    Name = "Tom Operator",
                    Role = "Operator",
                    Department = "PIM",
                    ViewAccess = "own",
                    PasswordHash = null,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                },
                new User
                {
                    Id = "90005",
                    Name = "Lisa Operator",
                    Role = "Operator",
                    Department = "AnP BAI",
                    ViewAccess = "own",
                    PasswordHash = null,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                }
            );

            modelBuilder.Entity<Department>().HasData(
                new Department { Id = 1, Name = "PIM", Description = "", CreatedAt = DateTime.UtcNow },
                new Department { Id = 2, Name = "AnP BAI", Description = "", CreatedAt = DateTime.UtcNow },
                new Department { Id = 3, Name = "AnP M&I", Description = "", CreatedAt = DateTime.UtcNow },
                new Department { Id = 4, Name = "DC", Description = "", CreatedAt = DateTime.UtcNow },
                new Department { Id = 5, Name = "Engineer", Description = "", CreatedAt = DateTime.UtcNow },
                new Department { Id = 6, Name = "PPIC", Description = "", CreatedAt = DateTime.UtcNow }
            );

            modelBuilder.Entity<DepartmentGroup>().HasData(
                new DepartmentGroup
                {
                    Id = 1,
                    GroupName = "AnP-All",
                    Departments = new List<string> { "AnP BAI", "AnP M&I" },
                    CreatedAt = DateTime.UtcNow
                }
            );
        }
    }
}
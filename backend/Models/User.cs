namespace FrontlineInventory.API.Models
{
    public class User
    {
        public string Id { get; set; } // Employee ID
        public string Name { get; set; }
        public string Role { get; set; } // Admin, Prod Lead, PPIC, Operator
        public string Department { get; set; }
        public string ViewAccess { get; set; } // all, own, or group name
        public string? PasswordHash { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }
}
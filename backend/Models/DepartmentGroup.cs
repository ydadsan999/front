namespace FrontlineInventory.API.Models
{
    public class DepartmentGroup
    {
        public int Id { get; set; }
        public string GroupName { get; set; }
        public List<string> Departments { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
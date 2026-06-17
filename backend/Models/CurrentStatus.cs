namespace FrontlineInventory.API.Models
{
    public class CurrentStatus
    {
        public int Id { get; set; }
        public string ItemId { get; set; }
        public string PartNumber { get; set; }
        public int Quantity { get; set; }
        public string CurrentLocation { get; set; }
        public string Department { get; set; }
        public string LastEmployeeId { get; set; }
        public DateTime LastUpdated { get; set; }
        public string Status { get; set; } // Stored or OUT
    }
}
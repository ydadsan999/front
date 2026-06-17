namespace FrontlineInventory.API.Models
{
    public class Transaction
    {
        public int Id { get; set; }
        public DateTime Timestamp { get; set; }
        public string EmployeeId { get; set; }
        public string Location { get; set; }
        public string ItemId { get; set; }
        public string PartNumber { get; set; }
        public int Quantity { get; set; }
        public string Status { get; set; }
        public string Department { get; set; }
    }
}
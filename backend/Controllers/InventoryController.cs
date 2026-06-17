using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using FrontlineInventory.API.Data;
using FrontlineInventory.API.Models;

namespace FrontlineInventory.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class InventoryController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public InventoryController(ApplicationDbContext context)
        {
            _context = context;
        }

        [HttpPost("scan")]
        public async Task<IActionResult> ScanItem([FromBody] ScanRequest request)
        {
            try
            {
                // Convert to Thailand timezone (UTC+7)
                var thailandTimeZone = TimeZoneInfo.FindSystemTimeZoneById("SE Asia Standard Time");
                var thailandTime = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, thailandTimeZone);
                var recordTime = request.ScannedAt.HasValue
                    ? TimeZoneInfo.ConvertTime(request.ScannedAt.Value, thailandTimeZone).DateTime
                    : thailandTime;
                
                // Check if item already exists in CurrentStatus
                var existingStatus = await _context.CurrentStatuses
                    .FirstOrDefaultAsync(s => s.ItemId == request.ItemId);
                
                // If scanning OUT, remove from inventory
                if (request.Status == "OUT")
                {
                    if (existingStatus != null)
                    {
                        _context.CurrentStatuses.Remove(existingStatus);
                    }
                }
                else
                {
                    // Normal scan (Stored)
                    if (existingStatus != null)
                    {
                        // UPDATE existing item
                        existingStatus.CurrentLocation = request.Locator;
                        existingStatus.Quantity = request.Quantity;
                        existingStatus.PartNumber = request.PartNumber;
                        existingStatus.LastUpdated = recordTime;
                        existingStatus.LastEmployeeId = request.ScannedBy;
                        existingStatus.Status = request.Status;
                        existingStatus.Department = request.Department;
                    }
                    else
                    {
                        // INSERT new item
                        var status = new CurrentStatus
                        {
                            ItemId = request.ItemId,
                            PartNumber = request.PartNumber,
                            Quantity = request.Quantity,
                            CurrentLocation = request.Locator,
                            Department = request.Department,
                            LastEmployeeId = request.ScannedBy,
                            LastUpdated = recordTime,
                            Status = request.Status
                        };
                        _context.CurrentStatuses.Add(status);
                    }
                }
                
                // Always add transaction record with the original scan time when provided.
                var transaction = new Transaction
                {
                    Timestamp = recordTime,
                    EmployeeId = request.ScannedBy,
                    Location = request.Locator,
                    ItemId = request.ItemId,
                    PartNumber = request.PartNumber,
                    Quantity = request.Quantity,
                    Status = request.Status,
                    Department = request.Department
                };
                
                _context.Transactions.Add(transaction);
                await _context.SaveChangesAsync();
                
                return Ok(new { 
                    message = "Scan recorded successfully",
                    itemId = request.ItemId,
                    action = request.Status == "OUT" ? "removed from inventory" : (existingStatus != null ? "updated" : "created")
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpGet("status")]
        public async Task<IActionResult> GetCurrentStatus([FromQuery] string department = null)
        {
            try
            {
                var query = _context.CurrentStatuses.AsQueryable();

                if (!string.IsNullOrEmpty(department) && department != "all")
                {
                    query = query.Where(s => s.Department == department);
                }

                var statuses = await query.OrderByDescending(s => s.LastUpdated).ToListAsync();
                return Ok(statuses);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpGet("status/{id}")]
        public async Task<IActionResult> GetStatusById(int id)
        {
            try
            {
                var status = await _context.CurrentStatuses.FindAsync(id);
                if (status == null)
                {
                    return NotFound(new { message = "Status not found" });
                }
                return Ok(status);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpDelete("status/{id}")]
        public async Task<IActionResult> DeleteStatus(int id)
        {
            try
            {
                var status = await _context.CurrentStatuses.FindAsync(id);
                if (status == null)
                {
                    return NotFound(new { message = "Status not found" });
                }

                _context.CurrentStatuses.Remove(status);
                await _context.SaveChangesAsync();
                return Ok(new { message = "Status deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpPost("clear")]
        public async Task<IActionResult> ClearInventory([FromBody] ClearInventoryRequest request)
        {
            try
            {
                var thailandTimeZone = TimeZoneInfo.FindSystemTimeZoneById("SE Asia Standard Time");
                var thailandTime = TimeZoneInfo.ConvertTimeFromUtc(DateTime.UtcNow, thailandTimeZone);

                if (request.Department == "ALL")
                {
                    var allStatuses = await _context.CurrentStatuses.ToListAsync();
                    
                    foreach (var status in allStatuses)
                    {
                        var transaction = new Transaction
                        {
                            Timestamp = thailandTime,
                            EmployeeId = request.EmployeeId,
                            Location = status.CurrentLocation,
                            ItemId = status.ItemId,
                            PartNumber = status.PartNumber,
                            Quantity = status.Quantity,
                            Status = "CLEARED",
                            Department = status.Department
                        };
                        _context.Transactions.Add(transaction);
                    }

                    _context.CurrentStatuses.RemoveRange(allStatuses);
                }
                else
                {
                    var statuses = await _context.CurrentStatuses
                        .Where(s => s.Department == request.Department)
                        .ToListAsync();
                    
                    foreach (var status in statuses)
                    {
                        var transaction = new Transaction
                        {
                            Timestamp = thailandTime,
                            EmployeeId = request.EmployeeId,
                            Location = status.CurrentLocation,
                            ItemId = status.ItemId,
                            PartNumber = status.PartNumber,
                            Quantity = status.Quantity,
                            Status = "CLEARED",
                            Department = status.Department
                        };
                        _context.Transactions.Add(transaction);
                    }

                    _context.CurrentStatuses.RemoveRange(statuses);
                }

                await _context.SaveChangesAsync();
                return Ok(new { message = "Inventory cleared successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpGet("by-part")]
        public async Task<IActionResult> GetInventoryByPart([FromQuery] string department = null)
        {
            try
            {
                var query = _context.CurrentStatuses.AsQueryable();

                if (!string.IsNullOrEmpty(department) && department != "all")
                {
                    query = query.Where(s => s.Department == department);
                }

                var grouped = await query
                    .GroupBy(s => s.PartNumber)
                    .Select(g => new
                    {
                        PartNumber = g.Key,
                        TotalQuantity = g.Sum(s => s.Quantity),
                        Locations = g.Select(s => new { s.CurrentLocation, s.Quantity, s.Department }).ToList()
                    })
                    .ToListAsync();

                return Ok(grouped);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        [HttpGet("by-locator")]
        public async Task<IActionResult> GetInventoryByLocator([FromQuery] string department = null)
        {
            try
            {
                var query = _context.CurrentStatuses.AsQueryable();

                if (!string.IsNullOrEmpty(department) && department != "all")
                {
                    query = query.Where(s => s.Department == department);
                }

                var grouped = await query
                    .GroupBy(s => s.CurrentLocation)
                    .Select(g => new
                    {
                        Locator = g.Key,
                        Items = g.Select(s => new { s.PartNumber, s.Quantity, s.Department }).ToList()
                    })
                    .ToListAsync();

                return Ok(grouped);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }
    }

    public class ScanRequest
    {
        public string ItemId { get; set; }
        public string PartNumber { get; set; }
        public int Quantity { get; set; }
        public string Locator { get; set; }
        public string Department { get; set; }
        public string ScannedBy { get; set; }
        public string Status { get; set; }
        public DateTimeOffset? ScannedAt { get; set; }
    }

    public class ClearInventoryRequest
    {
        public string Department { get; set; }
        public string EmployeeId { get; set; }
    }
}

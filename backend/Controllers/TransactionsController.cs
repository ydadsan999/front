using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using FrontlineInventory.API.Data;

namespace FrontlineInventory.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/[controller]")]
    public class TransactionsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public TransactionsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Transactions
        [HttpGet]
        public async Task<IActionResult> GetAllTransactions(
            [FromQuery] string? department = null,
            [FromQuery] DateTime? startDateTime = null,
            [FromQuery] DateTime? endDateTime = null)
        {
            try
            {
                var query = _context.Transactions.AsNoTracking().AsQueryable();

                if (!string.IsNullOrEmpty(department) && department != "all")
                {
                    query = query.Where(t => t.Department == department);
                }

                if (startDateTime.HasValue)
                {
                    query = query.Where(t => t.Timestamp >= startDateTime.Value);
                }

                if (endDateTime.HasValue)
                {
                    query = query.Where(t => t.Timestamp <= endDateTime.Value);
                }

                var transactions = await query
                    .OrderByDescending(t => t.Timestamp)
                    .ToListAsync();

                return Ok(transactions);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET: api/Transactions/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetTransactionById(int id)
        {
            try
            {
                var transaction = await _context.Transactions.FindAsync(id);
                if (transaction == null)
                {
                    return NotFound(new { message = "Transaction not found" });
                }
                return Ok(transaction);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET: api/Transactions/summary
        [HttpGet("summary")]
        public async Task<IActionResult> GetTransactionSummary([FromQuery] string? department = null)
        {
            try
            {
                var query = _context.Transactions.AsQueryable();

                if (!string.IsNullOrEmpty(department) && department != "all")
                {
                    query = query.Where(t => t.Department == department);
                }

                var summary = await query
                    .GroupBy(t => t.Status)
                    .Select(g => new
                    {
                        Status = g.Key,
                        Count = g.Count(),
                        TotalQuantity = g.Sum(t => t.Quantity)
                    })
                    .ToListAsync();

                return Ok(summary);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // DELETE: api/Transactions/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTransaction(int id)
        {
            try
            {
                var transaction = await _context.Transactions.FindAsync(id);
                if (transaction == null)
                {
                    return NotFound(new { message = "Transaction not found" });
                }

                _context.Transactions.Remove(transaction);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Transaction deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }
    }
}

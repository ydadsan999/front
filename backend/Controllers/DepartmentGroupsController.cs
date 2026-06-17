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
    public class DepartmentGroupsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DepartmentGroupsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/DepartmentGroups
        [HttpGet]
        public async Task<IActionResult> GetAllGroups()
        {
            try
            {
                var groups = await _context.DepartmentGroups
                    .OrderBy(g => g.GroupName)
                    .ToListAsync();
                return Ok(groups);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET: api/DepartmentGroups/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetGroupById(int id)
        {
            try
            {
                var group = await _context.DepartmentGroups.FindAsync(id);
                if (group == null)
                {
                    return NotFound(new { message = "Group not found" });
                }
                return Ok(group);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET: api/DepartmentGroups/name/{name}
        [HttpGet("name/{name}")]
        public async Task<IActionResult> GetGroupByName(string name)
        {
            try
            {
                var group = await _context.DepartmentGroups
                    .FirstOrDefaultAsync(g => g.GroupName == name);
                
                if (group == null)
                {
                    return NotFound(new { message = "Group not found" });
                }
                return Ok(group);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // POST: api/DepartmentGroups
        [HttpPost]
        public async Task<IActionResult> CreateGroup([FromBody] CreateDepartmentGroupRequest request)
        {
            try
            {
                // Check if group name already exists
                var existing = await _context.DepartmentGroups
                    .FirstOrDefaultAsync(g => g.GroupName == request.GroupName);
                
                if (existing != null)
                {
                    return Conflict(new { message = "Group with this name already exists" });
                }

                var group = new DepartmentGroup
                {
                    GroupName = request.GroupName,
                    Departments = request.Departments ?? new List<string>(),
                    CreatedAt = DateTime.UtcNow
                };

                _context.DepartmentGroups.Add(group);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetGroupById), new { id = group.Id }, group);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // PUT: api/DepartmentGroups/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateGroup(int id, [FromBody] UpdateDepartmentGroupRequest request)
        {
            try
            {
                var group = await _context.DepartmentGroups.FindAsync(id);
                if (group == null)
                {
                    return NotFound(new { message = "Group not found" });
                }

                // Check if new name conflicts with existing group
                if (!string.IsNullOrEmpty(request.GroupName) && request.GroupName != group.GroupName)
                {
                    var existing = await _context.DepartmentGroups
                        .FirstOrDefaultAsync(g => g.GroupName == request.GroupName);
                    
                    if (existing != null)
                    {
                        return Conflict(new { message = "Group with this name already exists" });
                    }
                }

                group.GroupName = request.GroupName ?? group.GroupName;
                group.Departments = request.Departments ?? group.Departments;

                await _context.SaveChangesAsync();
                return Ok(group);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // DELETE: api/DepartmentGroups/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteGroup(int id)
        {
            try
            {
                var group = await _context.DepartmentGroups.FindAsync(id);
                if (group == null)
                {
                    return NotFound(new { message = "Group not found" });
                }

                _context.DepartmentGroups.Remove(group);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Group deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }
    }

    public class CreateDepartmentGroupRequest
    {
        public string GroupName { get; set; }
        public List<string> Departments { get; set; }
    }

    public class UpdateDepartmentGroupRequest
    {
        public string? GroupName { get; set; }
        public List<string>? Departments { get; set; }
    }
}
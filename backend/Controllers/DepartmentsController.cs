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
    public class DepartmentsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public DepartmentsController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Departments
        [HttpGet]
        public async Task<IActionResult> GetAllDepartments()
        {
            try
            {
                var departments = await _context.Departments
                    .OrderBy(d => d.Name)
                    .ToListAsync();
                return Ok(departments);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET: api/Departments/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetDepartmentById(int id)
        {
            try
            {
                var department = await _context.Departments.FindAsync(id);
                if (department == null)
                {
                    return NotFound(new { message = "Department not found" });
                }
                return Ok(department);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET: api/Departments/name/{name}
        [HttpGet("name/{name}")]
        public async Task<IActionResult> GetDepartmentByName(string name)
        {
            try
            {
                var department = await _context.Departments
                    .FirstOrDefaultAsync(d => d.Name == name);
                
                if (department == null)
                {
                    return NotFound(new { message = "Department not found" });
                }
                return Ok(department);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // POST: api/Departments
        [HttpPost]
        public async Task<IActionResult> CreateDepartment([FromBody] CreateDepartmentRequest request)
        {
            try
            {
                // Check if department name already exists
                var existing = await _context.Departments
                    .FirstOrDefaultAsync(d => d.Name == request.Name);
                
                if (existing != null)
                {
                    return Conflict(new { message = "Department with this name already exists" });
                }

                var department = new Department
                {
                    Name = request.Name,
                    Description = request.Description,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Departments.Add(department);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetDepartmentById), new { id = department.Id }, department);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // PUT: api/Departments/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateDepartment(int id, [FromBody] UpdateDepartmentRequest request)
        {
            try
            {
                var department = await _context.Departments.FindAsync(id);
                if (department == null)
                {
                    return NotFound(new { message = "Department not found" });
                }

                // Check if new name conflicts with existing department
                if (!string.IsNullOrEmpty(request.Name) && request.Name != department.Name)
                {
                    var existing = await _context.Departments
                        .FirstOrDefaultAsync(d => d.Name == request.Name);
                    
                    if (existing != null)
                    {
                        return Conflict(new { message = "Department with this name already exists" });
                    }
                }

                department.Name = request.Name ?? department.Name;
                department.Description = request.Description ?? department.Description;

                await _context.SaveChangesAsync();
                return Ok(department);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // DELETE: api/Departments/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDepartment(int id)
        {
            try
            {
                var department = await _context.Departments.FindAsync(id);
                if (department == null)
                {
                    return NotFound(new { message = "Department not found" });
                }

                // Check if any users are assigned to this department
                var usersInDept = await _context.Users
                    .AnyAsync(u => u.Department == department.Name && u.IsActive);
                
                if (usersInDept)
                {
                    return BadRequest(new { message = "Cannot delete department with assigned users" });
                }

                _context.Departments.Remove(department);
                await _context.SaveChangesAsync();

                return Ok(new { message = "Department deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }
    }

    public class CreateDepartmentRequest
    {
        public string Name { get; set; }
        public string? Description { get; set; }
    }

    public class UpdateDepartmentRequest
    {
        public string? Name { get; set; }
        public string? Description { get; set; }
    }
}
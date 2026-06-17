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
    public class UsersController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public UsersController(ApplicationDbContext context)
        {
            _context = context;
        }

        // GET: api/Users
        [HttpGet]
        public async Task<IActionResult> GetAllUsers()
        {
            try
            {
                var users = await _context.Users
                    .Where(u => u.IsActive)
                    .OrderBy(u => u.Id)
                    .ToListAsync();
                return Ok(users);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET: api/Users/{id}
        [HttpGet("{id}")]
        public async Task<IActionResult> GetUserById(string id)
        {
            try
            {
                var user = await _context.Users.FindAsync(id);
                if (user == null || !user.IsActive)
                {
                    return NotFound(new { message = "User not found" });
                }
                return Ok(user);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // GET: api/Users/roles
        [HttpGet("roles")]
        public IActionResult GetRoles()
        {
            var roles = new[] { "Admin", "Prod Lead", "PPIC", "Operator" };
            return Ok(roles);
        }

        // POST: api/Users
        [HttpPost]
        public async Task<IActionResult> CreateUser([FromBody] CreateUserRequest request)
        {
            try
            {
                // Check if user already exists
                var existingUser = await _context.Users.FindAsync(request.Id);
                if (existingUser != null)
                {
                    return Conflict(new { message = "User with this ID already exists" });
                }

                var user = new User
                {
                    Id = request.Id,
                    Name = request.Name,
                    Role = request.Role,
                    Department = request.Department,
                    ViewAccess = request.ViewAccess ?? "own",
                    // HASH PASSWORD BEFORE SAVING
                    PasswordHash = !string.IsNullOrEmpty(request.PasswordHash) 
                        ? BCrypt.Net.BCrypt.HashPassword(request.PasswordHash) 
                        : null,
                    IsActive = true,
                    CreatedAt = DateTime.UtcNow
                };

                _context.Users.Add(user);
                await _context.SaveChangesAsync();

                return CreatedAtAction(nameof(GetUserById), new { id = user.Id }, user);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // PUT: api/Users/{id}
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateUser(string id, [FromBody] UpdateUserRequest request)
        {
            try
            {
                var user = await _context.Users.FindAsync(id);
                if (user == null)
                {
                    return NotFound(new { message = "User not found" });
                }

                user.Name = request.Name ?? user.Name;
                user.Role = request.Role ?? user.Role;
                user.Department = request.Department ?? user.Department;
                user.ViewAccess = request.ViewAccess ?? user.ViewAccess;
                
                // HASH PASSWORD BEFORE SAVING IF PROVIDED
                if (!string.IsNullOrEmpty(request.PasswordHash))
                {
                    user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.PasswordHash);
                }

                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();
                return Ok(user);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }

        // DELETE: api/Users/{id}
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteUser(string id)
        {
            try
            {
                var user = await _context.Users.FindAsync(id);
                if (user == null)
                {
                    return NotFound(new { message = "User not found" });
                }

                // Soft delete
                user.IsActive = false;
                user.UpdatedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();
                return Ok(new { message = "User deleted successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { error = ex.Message });
            }
        }
    }

    public class CreateUserRequest
    {
        public string Id { get; set; }
        public string Name { get; set; }
        public string Role { get; set; }
        public string Department { get; set; }
        public string? ViewAccess { get; set; }
        public string? PasswordHash { get; set; }
    }

    public class UpdateUserRequest
    {
        public string? Name { get; set; }
        public string? Role { get; set; }
        public string? Department { get; set; }
        public string? ViewAccess { get; set; }
        public string? PasswordHash { get; set; }
    }
}
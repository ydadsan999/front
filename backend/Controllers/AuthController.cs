using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using FrontlineInventory.API.Data;
using FrontlineInventory.API.Models;

namespace FrontlineInventory.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;

        public AuthController(ApplicationDbContext context, IConfiguration configuration)
        {
            _context = context;
            _configuration = configuration;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == request.BadgeId && u.IsActive);

            // If user not found in database, create guest user
            if (user == null)
            {
                var guestUser = new
                {
                    Id = request.BadgeId,
                    Name = "Guest User",
                    Role = "Guest",
                    Department = "General",
                    ViewAccess = "all"
                };

                // Generate token for guest
                var guestToken = GenerateGuestToken(guestUser.Id, guestUser.Name);

                return Ok(new
                {
                    token = guestToken,
                    user = guestUser
                });
            }

            // Existing user logic...
            if (!string.IsNullOrEmpty(user.PasswordHash))
            {
                return Ok(new
                {
                    requiresPassword = true,
                    user = new
                    {
                        user.Id,
                        user.Name,
                        user.Role,
                        user.Department,
                        user.ViewAccess
                    }
                });
            }

            var token = GenerateJwtToken(user);
            return Ok(new
            {
                token,
                user = new
                {
                    user.Id,
                    user.Name,
                    user.Role,
                    user.Department,
                    user.ViewAccess
                }
            });
        }

        // Add this new method
        private string GenerateGuestToken(string userId, string userName)
        {
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, userId),
                new Claim(ClaimTypes.Name, userName),
                new Claim(ClaimTypes.Role, "Guest"),
                new Claim("Department", "General"),
                new Claim("ViewAccess", "all")
            };

            var expiresInHours = double.Parse(_configuration["Jwt:ExpiresInHours"]);
            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(expiresInHours),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        [HttpPost("verify-password")]
        public async Task<IActionResult> VerifyPassword([FromBody] PasswordVerifyRequest request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == request.UserId && u.IsActive);
            
            if (user == null || string.IsNullOrEmpty(user.PasswordHash))
            {
                return Unauthorized(new { error = "Invalid credentials" });
            }

            // VERIFY PASSWORD - support both BCrypt hash and plain text (legacy)
            bool passwordValid = false;
            if (user.PasswordHash.StartsWith("$2"))
            {
                // BCrypt hash
                passwordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
            }
            else
            {
                // Plain text (legacy seed data) - auto-upgrade to BCrypt after login
                passwordValid = user.PasswordHash == request.Password;
                if (passwordValid)
                {
                    user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
                    user.UpdatedAt = DateTime.UtcNow;
                    await _context.SaveChangesAsync();
                }
            }

            if (!passwordValid)
            {
                return Unauthorized(new { error = "Invalid credentials" });
            }

            var token = GenerateJwtToken(user);
            
            return Ok(new
            {
                token,
                user = new { user.Id, user.Name, user.Role, user.Department, user.ViewAccess }
            });
        }

        private string GenerateJwtToken(User user)
        {
            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_configuration["Jwt:Key"]));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Name, user.Name),
                new Claim(ClaimTypes.Role, user.Role),
                new Claim("Department", user.Department),
                new Claim("ViewAccess", user.ViewAccess)
            };

            var expiresInHours = double.Parse(_configuration["Jwt:ExpiresInHours"]);
            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"],
                audience: _configuration["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(expiresInHours),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }

    public class LoginRequest
    {
        public string BadgeId { get; set; }
    }

    public class PasswordVerifyRequest
    {
        public string UserId { get; set; }
        public string Password { get; set; }
    }
}
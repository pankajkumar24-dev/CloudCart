
using Microsoft.AspNetCore.Mvc;

namespace UserService.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    [HttpGet]
    public IActionResult GetUsers()
    {
        var users = new[]
        {
            new
            {
                Id = 1,
                Name = "Rahul",
                Email = "rahul@example.com"
            },
            new
            {
                Id = 2,
                Name = "Amit",
                Email = "amit@example.com"
            }
        };

        return Ok(users);
    }
}

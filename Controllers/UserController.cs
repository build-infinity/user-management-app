using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Authorize]
[Route("users")]
public class UserController : ControllerBase
{
    private readonly UserService _userService;

    public UserController(UserService userService)
    {
        _userService = userService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAllUsers()
    {
        List<User> users = await _userService.GetAllUsersAsync();

        return Ok(users.Select(user => new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Status,
            user.RegisteredAt,
            user.LastLoginAt
        }));
    }

    [HttpPatch("block")]
    public async Task<IActionResult> BlockUsers(UserIdsRequest request)
    {
        var result = await _userService.BlockUsersAsync(request.UserIds);

        if (!result.Success)
            return ErrorResponse(result.Error!);

        return Ok(new { message = "Users blocked successfully." });
    }

    [HttpPatch("unblock")]
    public async Task<IActionResult> UnblockUsers(UserIdsRequest request)
    {
        var result = await _userService.UnblockUsersAsync(request.UserIds);

        if (!result.Success)
            return ErrorResponse(result.Error!);

        return Ok(new { message = "Users unblocked successfully." });
    }

    [HttpDelete]
    public async Task<IActionResult> DeleteUsers(UserIdsRequest request)
    {
        var result = await _userService.DeleteUsersAsync(request.UserIds);

        if (!result.Success)
            return ErrorResponse(result.Error!);

        return Ok(new { message = "Users deleted successfully." });
    }

    [HttpDelete("unverified")]
    public async Task<IActionResult> DeleteUnverifiedUsers()
    {
        int deletedCount = await _userService.DeleteUnverifiedUsersAsync();

        return Ok(new { message = $"{deletedCount} unverified users deleted successfully." });
    }

    private IActionResult ErrorResponse(Error error)
    {
        return error.ErrorType switch
        {
            ErrorType.UserNotFound => NotFound(error),
            ErrorType.InvalidUserSelection => BadRequest(error),
            _ => BadRequest(error)
        };
    }
}

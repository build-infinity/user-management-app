using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("auth")]
public class AuthController : ControllerBase
{
    private readonly AuthService _authService;
    public AuthController(AuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("signup")]
    public async Task<IActionResult> SignUp(SignUpRequest signUpRequest)
    {
        string baseUrl = $"{Request.Scheme}://{Request.Host}";
        var result = await _authService.SignUpAsync(signUpRequest, baseUrl);

        if(!result.Success)
            return ErrorResponse(result.Error!);
        
        return Created("", new {
           message = "User registration successful. Please check your email to verify your account."
         });
    }

    [HttpPost("signin")]
    public async Task<IActionResult> SignIn(SignInRequest signInRequest)
    {
        var result = await _authService.SignInAsync(signInRequest);
        if(!result.Success)

            return ErrorResponse(result.Error!);

        var claims = new[]
        {
            new Claim(ClaimTypes.Email, signInRequest.Email)
        };
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            new ClaimsPrincipal(identity));

        return Ok(new { message = "Sign in successful" });
    }

    [Authorize]
    [HttpPost("signout")]
    public async Task<IActionResult> SignOutUser()
    {
        await HttpContext.SignOutAsync(CookieAuthenticationDefaults.AuthenticationScheme);

        return Ok(new { message = "Signed out successfully." });
    }

    [AllowAnonymous]
    [HttpGet("verify")]
    public async Task<IActionResult> VerifyEmail([FromQuery]string token)
    {
        var result = await _authService.VerifyEmailAsync(token);

        if(!result.Success)
           return ErrorResponse(result.Error!);

        return Ok(new { message = "Email verified successfully." });
    }

    private IActionResult ErrorResponse(Error error)
    {
        return error.ErrorType switch
        {
            ErrorType.InvalidCredentials => Unauthorized(error),
            ErrorType.UserBlocked => Unauthorized(error),
            ErrorType.EmailAlreadyExists => BadRequest(error),
            ErrorType.InvalidToken => BadRequest(error),
            _ => BadRequest(error)
        };
    }
}

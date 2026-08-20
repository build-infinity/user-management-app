using System.ComponentModel.DataAnnotations;

public record SignInRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; init; } = null!;
    [Required]
    public string Password { get; init; } = null!;
}
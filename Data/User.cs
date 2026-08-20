public class User
{
    public int Id { get; set; }
    public string FullName { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string PasswordHash { get; set; } = null!;
    public UserStatus Status { get; set; }
    public DateTimeOffset RegisteredAt { get; set; }
    public DateTimeOffset? LastLoginAt { get; set; }
    
    public string? EmailVerificationtionToken { get; set; }
    public DateTimeOffset? EmailVerificationTokenExpiresAt { get; set; }
}

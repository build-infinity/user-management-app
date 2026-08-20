using Microsoft.EntityFrameworkCore;
using Npgsql;

public class AuthService
{
    private readonly AppDbContext _dbContext;   
    private readonly IEmailQueue _emailQueue;

    public AuthService(AppDbContext dbContext, IEmailQueue emailQueue)
    {
        _dbContext = dbContext;
        _emailQueue = emailQueue;
    }
    
    public async Task<(bool Success, Error? Error)> SignUpAsync(SignUpRequest signUpRequest, string baseUrl)
    {
        string verificationToken = Guid.NewGuid().ToString();

        User user = new User()
        {
            FullName = signUpRequest.FullName,
            Email = signUpRequest.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(signUpRequest.Password),
            Status = UserStatus.Unverified,
            RegisteredAt = DateTimeOffset.UtcNow,
            EmailVerificationtionToken = verificationToken,
            EmailVerificationTokenExpiresAt = DateTimeOffset.UtcNow.AddMinutes(5)
        };

        try
        {
            await _dbContext.Users.AddAsync(user);
            await _dbContext.SaveChangesAsync();
        }
        catch (DbUpdateException exception) when (
            exception.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation })
        {
            return (false, new Error("User with this email already exists.", ErrorType.EmailAlreadyExists));
        }

        string verificationLink = $"{baseUrl}/auth/verify?token={verificationToken}";

        _emailQueue.Enqueue(new VerificationEmail(signUpRequest.Email, verificationLink));

        return (true, null);
    }
    public async Task<(bool Success, Error? Error)> SignInAsync(SignInRequest signInRequest)
    {
        User? user = await _dbContext.Users.FirstOrDefaultAsync(u => u.Email == signInRequest.Email);

        if(user is null || !BCrypt.Net.BCrypt.Verify(signInRequest.Password, user.PasswordHash))
           return (false, new Error("Email or Password is incorrect", ErrorType.InvalidCredentials));

        if (user.Status == UserStatus.Blocked)
            return (false, new Error("User is blocked.", ErrorType.UserBlocked));

        user.LastLoginAt = DateTimeOffset.UtcNow;
        await _dbContext.SaveChangesAsync();

        return (true, null);
    }

    public async Task<(bool Success, Error? Error)> VerifyEmailAsync(string token)
    {
        User? user = await _dbContext.Users
                     .FirstOrDefaultAsync(u => u.EmailVerificationtionToken == token && u.EmailVerificationTokenExpiresAt > DateTimeOffset.UtcNow);
        if(user is null)
           return (false, new Error("Token is invalid", ErrorType.InvalidToken));
        
        if (user.Status != UserStatus.Blocked)
             user.Status = UserStatus.Active;

        user.EmailVerificationtionToken = string.Empty;
        user.EmailVerificationTokenExpiresAt = null;

        await _dbContext.SaveChangesAsync();

        return (true, null);
    }
}

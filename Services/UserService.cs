using Microsoft.EntityFrameworkCore;

public class UserService
{
    private readonly AppDbContext _dbContext;

    public UserService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<(bool Success, Error? Error)> BlockUsersAsync(IEnumerable<int> userIds)
    {
        return await UpdateUsersStatusAsync(userIds, UserStatus.Blocked);
    }

    public async Task<(bool Success, Error? Error)> UnblockUsersAsync(IEnumerable<int> userIds)
    {
        return await UpdateUsersStatusAsync(userIds, UserStatus.Active, onlyBlockedUsers: true);
    }
    public async Task<(bool Success, Error? Error)> DeleteUsersAsync(IEnumerable<int> userIds)
    {
        int[] ids = userIds.Distinct().ToArray();

        if (ids.Length == 0)
            return (false, new Error("At least one user must be selected.", ErrorType.InvalidUserSelection));

        List<User> users = await _dbContext.Users
            .Where(user => ids.Contains(user.Id))
            .ToListAsync();

        if (users.Count != ids.Length)
            return (false, new Error("One or more users were not found.", ErrorType.UserNotFound));

        _dbContext.Users.RemoveRange(users);
        await _dbContext.SaveChangesAsync();

        return (true, null);
    }

    public async Task<int> DeleteUnverifiedUsersAsync()
    {
        return await _dbContext.Users
            .Where(user => user.Status == UserStatus.Unverified)
            .ExecuteDeleteAsync();
    }

    public Task<bool> IsUserAllowedAsync(string email)
    {
        return _dbContext.Users.AnyAsync(user =>
            user.Email == email && user.Status != UserStatus.Blocked);
    }

    public Task<List<User>> GetAllUsersAsync()
    {
        return _dbContext.Users
            .AsNoTracking()
            .OrderByDescending(user => user.LastLoginAt ?? user.RegisteredAt)
            .ToListAsync();
    }

    private async Task<(bool Success, Error? Error)> UpdateUsersStatusAsync(
        IEnumerable<int> userIds,
        UserStatus status,
        bool onlyBlockedUsers = false)
    {
        int[] ids = userIds.Distinct().ToArray();

        if (ids.Length == 0)
            return (false, new Error("At least one user must be selected.", ErrorType.InvalidUserSelection));

        List<User> users = await _dbContext.Users
            .Where(user => ids.Contains(user.Id))
            .ToListAsync();

        if (users.Count != ids.Length)
            return (false, new Error("One or more users were not found.", ErrorType.UserNotFound));

        foreach (User user in users)
        {
            if (onlyBlockedUsers)
            {
                if (user.Status == UserStatus.Blocked)
                {
                    user.Status = string.IsNullOrEmpty(user.EmailVerificationtionToken)
                        ? UserStatus.Active
                        : UserStatus.Unverified;
                }

                continue;
            }

            user.Status = status;
        }

        await _dbContext.SaveChangesAsync();

        return (true, null);
    }
}
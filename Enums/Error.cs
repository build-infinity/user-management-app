public record Error(string Message, ErrorType ErrorType);

public enum ErrorType
{
    EmailAlreadyExists,
    InvalidCredentials,
    UserBlocked,
    InvalidToken,
    UserNotFound,
    InvalidUserSelection
}

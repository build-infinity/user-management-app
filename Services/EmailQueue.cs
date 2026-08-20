using System.Threading.Channels;

public record VerificationEmail(string Recipient, string VerificationLink);

public interface IEmailQueue
{
    void Enqueue(VerificationEmail email);
    IAsyncEnumerable<VerificationEmail> ReadAllAsync(CancellationToken cancellationToken);
}

public class EmailQueue : IEmailQueue
{
    private readonly Channel<VerificationEmail> _emails = Channel.CreateUnbounded<VerificationEmail>(
        new UnboundedChannelOptions { SingleReader = true });

    public void Enqueue(VerificationEmail email)
    {
        if (!_emails.Writer.TryWrite(email))
            throw new InvalidOperationException("Email could not be added to the queue.");
    }

    public IAsyncEnumerable<VerificationEmail> ReadAllAsync(CancellationToken cancellationToken)
    {
        return _emails.Reader.ReadAllAsync(cancellationToken);
    }
}

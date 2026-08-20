using System.Net;
using System.Net.Mail;

public class EmailBackgroundService : BackgroundService
{
    private readonly IEmailQueue _emailQueue;
    private readonly IConfiguration _configuration;

    public EmailBackgroundService(IEmailQueue emailQueue, IConfiguration configuration)
    {
        _emailQueue = emailQueue;
        _configuration = configuration;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        try
        {
            await foreach (VerificationEmail email in _emailQueue.ReadAllAsync(stoppingToken))
            {
                try
                {
                    await SendVerificationEmailAsync(email);
                }
                catch (Exception exception)
                {
                    Console.WriteLine($"Failed to send a verification email to {email.Recipient}: {exception}");
                }
            }
        }
        catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
        {
        }
    }

    private async Task SendVerificationEmailAsync(VerificationEmail email)
    {
        using var smtpClient = new SmtpClient(
            _configuration["Smtp:Host"],
            int.Parse(_configuration["Smtp:Port"]!));

        smtpClient.Credentials = new NetworkCredential(
            _configuration["Smtp:UserName"],
            _configuration["Smtp:Password"]);
        smtpClient.EnableSsl = true;

        using var message = new MailMessage();
        message.From = new MailAddress(_configuration["Smtp:UserName"]!);
        message.To.Add(email.Recipient);
        message.Subject = "Email Verification";
        message.Body = $"""
            <h2>Email verification</h2>
            <p>Click the link below to verify your email:</p>
            <a href="{email.VerificationLink}">Verify email</a>
            """;
        message.IsBodyHtml = true;

        await smtpClient.SendMailAsync(message);
    }
}
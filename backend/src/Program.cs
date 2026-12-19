using backend;
using backend.Auth;

if (args is ["hash-password", var plain])
{
    Console.WriteLine(PasswordHashing.Hash(plain));
    return;
}

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSignalR();
builder.Services.AddHostAuth(builder.Configuration);

var app = builder.Build();
app.UseHostAuth();

app.Use(async (context, next) =>
{
    if (context.Request.Path.StartsWithSegments("/hubs/vote") &&
        (!context.Request.Cookies.TryGetValue(VoteHub.VoterCookieName, out var voterId) ||
         string.IsNullOrWhiteSpace(voterId)))
    {
        voterId = Guid.NewGuid().ToString("N");
        context.Items[VoteHub.VoterCookieName] = voterId;
        context.Response.Cookies.Append(VoteHub.VoterCookieName, voterId, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Lax,
            IsEssential = true,
            Path = "/"
        });
    }

    await next();
});

app.MapAuthEndpoints();
app.MapGet("/", () => "Hello Bananas!");
app.MapHub<VoteHub>("/hubs/vote");

app.Run();
using backend;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSignalR();
// var MyAllowSpecificOrigins = "_myAllowSpecificOrigins";
// builder.Services.AddCors(options =>
// {
//     options.AddPolicy(
//         name: MyAllowSpecificOrigins,
//         policy  =>
//         {
//             policy.WithOrigins("http://localhost:5173")
//                 .AllowAnyHeader()
//                 .AllowAnyMethod();
//         });
// });


var app = builder.Build();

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

app.MapGet("/", () => "Hello Bananas!");
app.MapHub<VoteHub>("/hubs/vote");

app.Run();

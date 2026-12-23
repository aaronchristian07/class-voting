using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

namespace backend.Auth;

public static class AuthServiceCollectionExtensions
{
    public const string RateLimitPolicy = "auth";
    public const string ClientIdCookie = "client_id";

    public static IServiceCollection AddHostAuth(this IServiceCollection services, IConfiguration config)
    {
        var options = AuthOptions.Load(config);
        services.AddSingleton(options);
        services.AddSingleton<TokenService>();
        services.AddSingleton<RefreshTokenStore>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(jwt =>
            {
                jwt.MapInboundClaims = false;
                jwt.TokenValidationParameters = new TokenValidationParameters
                {
                    IssuerSigningKey = options.SigningKey,
                    ValidIssuer = AuthOptions.Issuer,
                    ValidAudience = AuthOptions.Audience,
                    ValidateIssuerSigningKey = true,
                    ValidateLifetime = true,
                    RoleClaimType = "role",
                    ClockSkew = TimeSpan.FromSeconds(10),
                };
                jwt.Events = new JwtBearerEvents
                {
                    OnMessageReceived = context =>
                    {
                        var accessToken = context.Request.Query["access_token"];
                        if (!string.IsNullOrEmpty(accessToken) &&
                            context.HttpContext.Request.Path.StartsWithSegments("/hubs/vote"))
                        {
                            context.Token = accessToken;
                        }
                        return Task.CompletedTask;
                    }
                };
            });
        services.AddAuthorization();
        
        
        services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            o.AddPolicy(RateLimitPolicy, _ => RateLimitPartition.GetFixedWindowLimiter(
                "login",
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = 20,
                    Window = TimeSpan.FromMinutes(1),
                    QueueLimit = 0,
                }));

            o.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(ctx =>
            {
                if (!ctx.Request.Path.StartsWithSegments("/api/auth/login"))
                    return RateLimitPartition.GetNoLimiter("other");

                var clientId = ctx.Items[ClientIdCookie] as string ?? "no-cookie";
                return RateLimitPartition.GetFixedWindowLimiter(
                    clientId,
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 5,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                    });
            });
        });

        return services;
    }

    public static WebApplication UseHostAuth(this WebApplication app)
    {
        app.Use(async (ctx, next) =>
        {
            if (!ctx.Request.Cookies.TryGetValue(ClientIdCookie, out var id) ||
                string.IsNullOrWhiteSpace(id))
            {
                id = Guid.NewGuid().ToString("N");
                ctx.Response.Cookies.Append(ClientIdCookie, id, new CookieOptions
                {
                    HttpOnly = true,
                    SameSite = SameSiteMode.Lax,
                    IsEssential = true,
                    Path = "/",
                });
            }
            ctx.Items[ClientIdCookie] = id;

            await next();
        });

        app.UseRateLimiter();
        app.UseAuthentication();
        app.UseAuthorization();
        return app;
    }
}
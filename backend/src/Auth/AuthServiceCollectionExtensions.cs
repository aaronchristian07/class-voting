using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

namespace backend.Auth;

public static class AuthServiceCollectionExtensions
{
    public const string RateLimitPolicy = "auth";

    public static IServiceCollection AddHostAuth(this IServiceCollection services, IConfiguration config)
    {
        var options = AuthOptions.Load(config); // fails at boot if env is missing
        services.AddSingleton(options);
        services.AddSingleton<TokenService>();
        services.AddSingleton<RefreshTokenStore>();

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(jwt => jwt.TokenValidationParameters = new TokenValidationParameters
            {
                IssuerSigningKey = options.SigningKey,
                ValidIssuer = AuthOptions.Issuer,
                ValidAudience = AuthOptions.Audience,
                ValidateIssuerSigningKey = true,
                ValidateLifetime = true,
                ClockSkew = TimeSpan.FromSeconds(10),
            });
        services.AddAuthorization();

        services.AddRateLimiter(o =>
        {
            o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            o.AddPolicy(RateLimitPolicy, ctx => RateLimitPartition.GetFixedWindowLimiter(
                ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions
                {
                    PermitLimit = 5,
                    Window = TimeSpan.FromMinutes(1),
                }));
        });

        return services;
    }

    public static WebApplication UseHostAuth(this WebApplication app)
    {
        app.UseRateLimiter();
        app.UseAuthentication();
        app.UseAuthorization();
        return app;
    }
}
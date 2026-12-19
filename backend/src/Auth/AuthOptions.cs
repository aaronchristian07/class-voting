using Microsoft.IdentityModel.Tokens;

namespace backend.Auth;

public sealed record AuthOptions(string PasswordHash, string JwtKey)
{
    public const string Issuer = "host-app";
    public const string Audience = "host-app";
    public static readonly TimeSpan AccessLifetime = TimeSpan.FromMinutes(10);
    public static readonly TimeSpan RefreshLifetime = TimeSpan.FromDays(7);

    public SymmetricSecurityKey SigningKey { get; } = new(Convert.FromBase64String(JwtKey));

    public static AuthOptions Load(IConfiguration config)
    {
        var section = config.GetSection("Auth");
        return new(
            section["PasswordHash"] ?? throw new InvalidOperationException("Auth__PasswordHash is not set"),
            section["JwtKey"] ?? throw new InvalidOperationException("Auth__JwtKey is not set"));
    }
}
using System.Security.Claims;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace backend.Auth;

public sealed class TokenService(AuthOptions options)
{
    private readonly SigningCredentials _credentials = new(options.SigningKey, SecurityAlgorithms.HmacSha256);
    private readonly JsonWebTokenHandler _handler = new();

    public string CreateAccessToken() => _handler.CreateToken(new SecurityTokenDescriptor
    {
        Issuer = AuthOptions.Issuer,
        Audience = AuthOptions.Audience,
        Subject = new ClaimsIdentity([
            new Claim("sub", "host"),
            new Claim("role", "host"),
        ]),
        Expires = DateTime.UtcNow + AuthOptions.AccessLifetime,
        SigningCredentials = _credentials,
    });
}
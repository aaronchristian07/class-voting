using System.Security.Cryptography;
using backend.Auth;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Xunit;

namespace backend.Tests;

public class AuthUnitTests
{
    private static AuthOptions CreateTestOptions()
    {
        var key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        var hash = PasswordHashing.Hash("test-password", iterations: 1000);
        return new AuthOptions(hash, key);
    }

    [Fact]
    public void PasswordHashing_VerifiesCorrectPassword_AndRejectsWrongPassword()
    {
        var hash = PasswordHashing.Hash("s3cr3t!", iterations: 1000);

        Assert.True(PasswordHashing.Verify("s3cr3t!", hash));
        Assert.False(PasswordHashing.Verify("wrong", hash));
        Assert.False(PasswordHashing.Verify("", hash));
        Assert.False(PasswordHashing.Verify("s3cr3t!", "malformed"));
    }

    [Fact]
    public async Task TokenService_CreateAccessToken_IncludesHostSubAndRoleClaims()
    {
        var options = CreateTestOptions();
        var service = new TokenService(options);

        var jwt = service.CreateAccessToken();
        var handler = new JsonWebTokenHandler { MapInboundClaims = false };
        var result = await handler.ValidateTokenAsync(jwt, new TokenValidationParameters
        {
            IssuerSigningKey = options.SigningKey,
            ValidIssuer = AuthOptions.Issuer,
            ValidAudience = AuthOptions.Audience,
            ValidateIssuerSigningKey = true,
            ValidateLifetime = true,
        });

        Assert.True(result.IsValid);
        Assert.Equal("host", result.Claims["sub"]?.ToString());
        Assert.Equal("host", result.Claims["role"]?.ToString());
    }

    [Fact]
    public void RefreshTokenStore_RotatesOnce_RejectsReplay_AndSupportsRevoke()
    {
        var store = new RefreshTokenStore();
        var first = store.Issue();

        Assert.True(store.TryRotate(first, out var second));
        Assert.NotEqual(first, second);

        // Replaying the old token must fail
        Assert.False(store.TryRotate(first, out _));

        // Revoking the current token prevents further rotation
        store.Revoke(second);
        Assert.False(store.TryRotate(second, out _));
    }
}

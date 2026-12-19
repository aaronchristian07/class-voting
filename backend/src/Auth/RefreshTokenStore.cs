using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;

namespace backend.Auth;

public sealed class RefreshTokenStore
{
    private readonly ConcurrentDictionary<string, DateTime> _tokens = new();

    public string Issue()
    {
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        _tokens[Hash(token)] = DateTime.UtcNow + AuthOptions.RefreshLifetime;
        return token;
    }

    public bool TryRotate(string oldToken, out string newToken)
    {
        newToken = "";
        if (!_tokens.TryRemove(Hash(oldToken), out var expiry) || expiry < DateTime.UtcNow)
            return false;
        newToken = Issue();
        return true;
    }

    public void Revoke(string token) => _tokens.TryRemove(Hash(token), out _);

    private static string Hash(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token)));
}
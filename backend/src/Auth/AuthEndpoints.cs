namespace backend.Auth;

public sealed record LoginRequest(string Password);

public static class AuthEndpoints
{
    private const string CookieName = "refresh";
    private const string CookiePath = "/api/auth";

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/auth");
        group.MapPost("/login", Login).RequireRateLimiting(AuthServiceCollectionExtensions.RateLimitPolicy);
        group.MapPost("/refresh", Refresh).RequireRateLimiting(AuthServiceCollectionExtensions.RateLimitPolicy);
        group.MapPost("/logout", Logout);
        return app;
    }

    private static IResult Login(
        LoginRequest req, HttpContext ctx,
        AuthOptions options, TokenService tokens, RefreshTokenStore store)
    {
        if (string.IsNullOrEmpty(req.Password) ||
            !PasswordHashing.Verify(req.Password, options.PasswordHash))
            return Results.Unauthorized();

        SetRefreshCookie(ctx, store.Issue());
        return Results.Ok(new { accessToken = tokens.CreateAccessToken() });
    }

    private static IResult Refresh(HttpContext ctx, TokenService tokens, RefreshTokenStore store)
    {
        var old = ctx.Request.Cookies[CookieName];
        if (old is null || !store.TryRotate(old, out var next))
            return Results.Unauthorized();

        SetRefreshCookie(ctx, next);
        return Results.Ok(new { accessToken = tokens.CreateAccessToken() });
    }

    private static IResult Logout(HttpContext ctx, RefreshTokenStore store)
    {
        if (ctx.Request.Cookies[CookieName] is { } token) store.Revoke(token);
        ctx.Response.Cookies.Delete(CookieName, new CookieOptions { Path = CookiePath });
        return Results.NoContent();
    }

    private static void SetRefreshCookie(HttpContext ctx, string token) =>
        ctx.Response.Cookies.Append(CookieName, token, new CookieOptions
        {
            HttpOnly = true,
            SameSite = SameSiteMode.Strict,
            Secure = ctx.Request.IsHttps,
            Path = CookiePath,
            MaxAge = AuthOptions.RefreshLifetime,
        });
}
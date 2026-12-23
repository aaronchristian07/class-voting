using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using backend.Auth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.SignalR;
using Microsoft.AspNetCore.SignalR.Client;
using Microsoft.Extensions.DependencyInjection;
using Xunit;

namespace backend.Tests;

public class TestBackendFactory : WebApplicationFactory<Program>
{
    public const string TestPassword = "host-test-password";
    private readonly string _passwordHash = PasswordHashing.Hash(TestPassword, iterations: 1000);
    private readonly string _jwtKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Auth:PasswordHash", _passwordHash);
        builder.UseSetting("Auth:JwtKey", _jwtKey);
    }
}

public class VoteHubIntegrationTests(TestBackendFactory factory) : IClassFixture<TestBackendFactory>
{
    private HubConnection CreateHubConnection(string? accessToken = null)
    {
        var hubUrl = new Uri(factory.Server.BaseAddress, "/hubs/vote");
        return new HubConnectionBuilder()
            .WithUrl(hubUrl, options =>
            {
                options.HttpMessageHandlerFactory = _ => factory.Server.CreateHandler();
                if (accessToken is not null)
                {
                    options.AccessTokenProvider = () => Task.FromResult<string?>(accessToken);
                }
            })
            .Build();
    }

    private string CreateHostToken()
    {
        using var scope = factory.Services.CreateScope();
        return scope.ServiceProvider.GetRequiredService<TokenService>().CreateAccessToken();
    }

    [Fact]
    public async Task AuthEndpoints_LoginRefreshLogout_WorkEndToEnd()
    {
        var client = factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            HandleCookies = true,
        });

        // Wrong password -> 401
        var badLogin = await client.PostAsJsonAsync("/api/auth/login", new { password = "wrong" });
        Assert.Equal(HttpStatusCode.Unauthorized, badLogin.StatusCode);

        // Valid password -> 200 + accessToken + refresh cookie
        var goodLogin = await client.PostAsJsonAsync("/api/auth/login", new { password = TestBackendFactory.TestPassword });
        Assert.Equal(HttpStatusCode.OK, goodLogin.StatusCode);
        var loginBody = await goodLogin.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(string.IsNullOrWhiteSpace(loginBody.GetProperty("accessToken").GetString()));

        // Refresh -> 200 + new accessToken
        var refresh = await client.PostAsync("/api/auth/refresh", null);
        Assert.Equal(HttpStatusCode.OK, refresh.StatusCode);
        var refreshBody = await refresh.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(string.IsNullOrWhiteSpace(refreshBody.GetProperty("accessToken").GetString()));

        // Logout -> 204, subsequent refresh -> 401
        var logout = await client.PostAsync("/api/auth/logout", null);
        Assert.Equal(HttpStatusCode.NoContent, logout.StatusCode);

        var refreshAfterLogout = await client.PostAsync("/api/auth/refresh", null);
        Assert.Equal(HttpStatusCode.Unauthorized, refreshAfterLogout.StatusCode);
    }

    [Fact]
    public async Task AnonymousClient_CannotInvokeHostOnlyMethods_ButCanInvokePublicMethods()
    {
        await using var anon = CreateHubConnection();
        var stateTcs = new TaskCompletionSource<string>();
        anon.On<string>("SyncSessionState", s => stateTcs.TrySetResult(s));

        await anon.StartAsync();

        // Public method succeeds
        await anon.InvokeAsync("GetSessionState");
        var state = await stateTcs.Task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.Contains(state, new[] { "Loading", "Ongoing" });

        // Host-only methods reject anonymous caller
        await Assert.ThrowsAsync<HubException>(() => anon.InvokeAsync("ToggleSessionState"));
        await Assert.ThrowsAsync<HubException>(() => anon.InvokeAsync("SetDefaultVote", "yes"));
        await Assert.ThrowsAsync<HubException>(() => anon.InvokeAsync("SetIncludeHost", true));
        await Assert.ThrowsAsync<HubException>(() => anon.InvokeAsync("GetIncludeHost"));
    }

    [Fact]
    public async Task HostWithJwt_CanControlSession_AndBroadcastToVoter()
    {
        var token = CreateHostToken();
        await using var host = CreateHubConnection(token);
        await using var voter = CreateHubConnection();

        var voterStateEvents = new List<string>();
        var startedTcs = new TaskCompletionSource<bool>();
        var endedTcs = new TaskCompletionSource<bool>();
        var votesTcs = new TaskCompletionSource<int[]>();

        voter.On<string>("SyncSessionState", s =>
        {
            voterStateEvents.Add(s);
            if (s == "Ongoing") startedTcs.TrySetResult(true);
            if (s == "Loading" && startedTcs.Task.IsCompleted) endedTcs.TrySetResult(true);
        });
        host.On<int[]>("SyncVotes", v =>
        {
            if (v[0] == 1) votesTcs.TrySetResult(v);
        });

        await host.StartAsync();
        await voter.StartAsync();

        // Host starts session
        await host.InvokeAsync("ToggleSessionState");
        await startedTcs.Task.WaitAsync(TimeSpan.FromSeconds(5));

        // Voter casts a vote
        await voter.InvokeAsync("CastVote", new { vote = "yes" });
        var votes = await votesTcs.Task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.Equal([1, 0], votes);

        // Host ends session (resets votes)
        await host.InvokeAsync("ToggleSessionState");
        await endedTcs.Task.WaitAsync(TimeSpan.FromSeconds(5));
        Assert.Contains("Ongoing", voterStateEvents);
        Assert.Contains("Loading", voterStateEvents);
    }
}

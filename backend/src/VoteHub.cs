using Microsoft.AspNetCore.SignalR;

namespace backend;

public record VoteRequestDto
{
    public required string vote { get; init; }
    public string? desc { get; init; }
}

public class VoteHub : Hub
{
    static int[] votes = {0, 0};

    public async Task CastVote(VoteRequestDto payload)
    {
        Console.WriteLine($"payload: {payload.vote}, {payload.desc}");
        updateVote(payload);
        await SyncVotes();
    }

    private void updateVote(VoteRequestDto payload)
    {
        int index = (payload.vote.ToLowerInvariant() == "yes") ? 0 : 1;
        votes[index]++;
    }

    public async Task SyncVotes()
    {
        Console.WriteLine($"Syncing votes: {votes[0]}, {votes[1]}");
        await Clients.All.SendAsync("SyncVotes", votes);
    }

    public async Task GetVotes()
    {
        Console.WriteLine("get votes");
        await Clients.Caller.SendAsync("SyncVotes", votes);
    }

    // async Task SomeMethod(IHubContext<MyHub> context)
    // {
    //     using var cancellationTokenSource =
    //         new CancellationTokenSource(TimeSpan.FromSeconds(30));

    //     string result = await context.Clients.Client(connectionID).InvokeAsync<string>(
    //         "GetMessage", cancellationTokenSource.Token);
    // }
}

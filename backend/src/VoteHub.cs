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
        await SubmitVote();
    }

    private void updateVote(VoteRequestDto payload)
    {
        int index = (payload.vote.ToLowerInvariant() == "yes") ? 0 : 1;
        votes[index]++;
    }

    public async Task SubmitVote()
    {
        Console.WriteLine($"Submitting votes: {votes[0]}, {votes[1]}");
        await Clients.All.SendAsync("SubmitVote", votes);
    }


}

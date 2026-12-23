using System.Collections.Concurrent;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace backend;

public record VoteRequestDto
{
    public required string vote { get; init; }
}

public record CommentRequestDto
{
    public required string text { get; init; }
}

public record Comment
{
    public required string voterId { get; init; }
    public required string text { get; init; }
    public required DateTimeOffset createdAt { get; init; }
}

public class VoteHub(IHubContext<VoteHub> hubContext) : Hub
{
    public const string VoterCookieName = "voter_id";
    private static readonly TimeSpan VoteTtl = TimeSpan.FromMinutes(1);

    private sealed class VoterState
    {
        public int? VoteIndex { get; set; }
        public HashSet<string> ActiveConnections { get; } = [];
        public CancellationTokenSource? ExpiryCts { get; set; }
    }

    private static readonly Lock _lock = new();
    private static readonly int[] _votes = [0, 0];
    private static readonly ConcurrentDictionary<string, Comment> _comments = [];
    private static bool _isSessionOngoing = false;
    private static int? _defaultVoteIndex = null;
    private static bool _includeHostAsVoter = false;
    private static readonly Dictionary<string, VoterState> _voters = new();
    private static readonly Dictionary<string, string> _connectionToVoter = new();

    public override async Task OnConnectedAsync()
    {
        var voterId = ResolveVoterId();
        int[]? votesSnapshot = null;

        lock (_lock)
        {
            _connectionToVoter[Context.ConnectionId] = voterId;

            if (!_voters.TryGetValue(voterId, out var state))
            {
                state = new VoterState();
                _voters[voterId] = state;
            }

            state.ActiveConnections.Add(Context.ConnectionId);

            if (state.ExpiryCts is not null)
            {
                state.ExpiryCts.Cancel();
                state.ExpiryCts.Dispose();
                state.ExpiryCts = null;
                Console.WriteLine($"Voter {voterId} reconnected; cancelled vote expiration.");
            }

            if (_isSessionOngoing && state.VoteIndex is null && _defaultVoteIndex is int defaultIdx)
            {
                state.VoteIndex = defaultIdx;
                _votes[defaultIdx]++;
                votesSnapshot = (int[])_votes.Clone();
            }
        }

        if (votesSnapshot is not null)
        {
            await Clients.All.SendAsync("SyncVotes", votesSnapshot);
        }

        await base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        CancellationTokenSource? expiryCts = null;
        string? voterIdToExpire = null;

        lock (_lock)
        {
            if (_connectionToVoter.Remove(Context.ConnectionId, out var voterId) &&
                _voters.TryGetValue(voterId, out var state))
            {
                state.ActiveConnections.Remove(Context.ConnectionId);

                if (state.ActiveConnections.Count == 0 && state.VoteIndex is not null)
                {
                    state.ExpiryCts?.Cancel();
                    state.ExpiryCts?.Dispose();
                    expiryCts = new CancellationTokenSource();
                    state.ExpiryCts = expiryCts;
                    voterIdToExpire = voterId;
                }
                else if (state.ActiveConnections.Count == 0 && state.VoteIndex is null)
                {
                    _voters.Remove(voterId);
                }
            }
        }

        if (expiryCts is not null && voterIdToExpire is not null)
        {
            _ = ExpireVoteAfterTtlAsync(voterIdToExpire, expiryCts);
        }

        return base.OnDisconnectedAsync(exception);
    }

    public async Task CastVote(VoteRequestDto payload)
    {
        Console.WriteLine($"Cast vote: {payload.vote}");
        int newIndex = payload.vote.Equals("yes", StringComparison.OrdinalIgnoreCase) ? 0 : 1;
        string voterId = ResolveVoterId();
        int[]? votesSnapshot = null;

        lock (_lock)
        {
            if (!_isSessionOngoing)
            {
                return;
            }

            if (!_voters.TryGetValue(voterId, out var state))
            {
                state = new VoterState();
                _voters[voterId] = state;
            }

            if (state.VoteIndex != newIndex)
            {
                if (state.VoteIndex is int oldIndex)
                {
                    _votes[oldIndex] = Math.Max(0, _votes[oldIndex] - 1);
                }

                _votes[newIndex]++;
                state.VoteIndex = newIndex;
                votesSnapshot = (int[])_votes.Clone();
            }
        }

        if (votesSnapshot is not null)
        {
            Console.WriteLine($"Syncing votes: {votesSnapshot[0]}, {votesSnapshot[1]}");
            await Clients.All.SendAsync("SyncVotes", votesSnapshot);
            await Clients.Caller.SendAsync("SyncMyVote", VoteIndexToString(newIndex));
        }
    }

    public async Task PublishComment(CommentRequestDto payload)
    {
        Console.WriteLine($"Publishing comment: {payload}");
        string voterId = ResolveVoterId();
        Comment? newComment = null;

        lock (_lock)
        {
            if (!_isSessionOngoing)
            {
                return;
            }

            if (!_voters.TryGetValue(voterId, out var state))
            {
                state = new VoterState();
                _voters[voterId] = state;
            }

            newComment = new Comment{
                voterId = voterId,
                text = payload.text,
                createdAt = DateTimeOffset.UtcNow
            };
            _comments[voterId] = newComment; 
        }

        if (newComment is not null)
        {
            Console.WriteLine($"Syncing comment: {newComment}");
            await Clients.All.SendAsync("SyncComments", newComment);
        }
    }

    public async Task DeleteComment()
    {
        string voterId = ResolveVoterId();

        if (!_isSessionOngoing)
            throw new HubException("The session has ended.");

        if (!_comments.TryRemove(voterId, out _))
            throw new HubException("You have no comment to delete.");

        await Clients.All.SendAsync("SyncDeleteComment", voterId);
    }

    public async Task GetVotes()
    {
        int[] votesSnapshot;
        lock (_lock)
        {
            votesSnapshot = (int[])_votes.Clone();
        }

        Console.WriteLine($"Getting votes: {votesSnapshot[0]}, {votesSnapshot[1]}");
        await Clients.Caller.SendAsync("SyncVotes", votesSnapshot);
    }

    public async Task GetComments()
    {
        Comment[] comments = [];
        lock (_lock)
        {
            comments = _comments.Values.OrderBy(c => c.createdAt).ToArray();
        }

        Console.WriteLine("Getting all comments...");
        await Clients.Caller.SendAsync("SyncAllComments", comments);
    }

    public async Task GetSessionState()
    {
        string state;
        lock (_lock)
        {
            state = _isSessionOngoing ? "Ongoing" : "Loading";
        }

        await Clients.Caller.SendAsync("SyncSessionState", state);
    }

    [Authorize(Roles = "host")]
    public async Task ToggleSessionState()
    {
        string state;
        int[]? votesSnapshot = null;
        bool resetMyVote = false;

        lock (_lock)
        {
            _isSessionOngoing = !_isSessionOngoing;
            state = _isSessionOngoing ? "Ongoing" : "Loading";

            if (_isSessionOngoing)
            {
                if (_defaultVoteIndex is int defaultIdx)
                {
                    foreach (var voter in _voters.Values)
                    {
                        if (voter.ActiveConnections.Count > 0 && voter.VoteIndex is null)
                        {
                            voter.VoteIndex = defaultIdx;
                            _votes[defaultIdx]++;
                        }
                    }
                    if (!_includeHostAsVoter)
                    {
                        _votes[defaultIdx]--;   
                    }

                    votesSnapshot = (int[])_votes.Clone();
                }
            }
            else
            {
                _votes[0] = 0;
                _votes[1] = 0;

                foreach (var voterId in _voters.Keys.ToList())
                {
                    var voter = _voters[voterId];
                    voter.VoteIndex = null;
                    if (voter.ExpiryCts is not null)
                    {
                        voter.ExpiryCts.Cancel();
                        voter.ExpiryCts.Dispose();
                        voter.ExpiryCts = null;
                    }

                    if (voter.ActiveConnections.Count == 0)
                    {
                        _voters.Remove(voterId);
                    }
                }

                votesSnapshot = (int[])_votes.Clone();
                resetMyVote = true;
            }
        }

        Console.WriteLine($"Session state changed to: {state}");
        await Clients.All.SendAsync("SyncSessionState", state);

        if (votesSnapshot is not null)
        {
            await Clients.All.SendAsync("SyncVotes", votesSnapshot);
        }

        if (resetMyVote)
        {
            await Clients.All.SendAsync("SyncMyVote", (string?)null);
        }
    }

    [Authorize(Roles = "host")]
    public async Task SetDefaultVote(string? defaultVote)
    {
        string? normalized;
        lock (_lock)
        {
            _defaultVoteIndex = defaultVote?.ToLowerInvariant() switch
            {
                "yes" => 0,
                "no" => 1,
                _ => null
            };
            normalized = VoteIndexToString(_defaultVoteIndex);
        }

        Console.WriteLine($"Default vote set to: {normalized ?? "None"}");
        await Clients.All.SendAsync("SyncDefaultVote", normalized);
    }

    [Authorize(Roles = "host")]
    public async Task SetIncludeHost(bool include)
    {
        lock (_lock)
        {
            _includeHostAsVoter = include;
        }

        Console.WriteLine($"Include host as voter: {include}");
        await Clients.Caller.SendAsync("SyncIncludeHost", include);
    }

    public async Task GetDefaultVote()
    {
        string? normalized;
        lock (_lock)
        {
            normalized = VoteIndexToString(_defaultVoteIndex);
        }

        await Clients.Caller.SendAsync("SyncDefaultVote", normalized);
    }

    [Authorize(Roles = "host")]
    public async Task GetIncludeHost()
    {
        bool include;
        lock (_lock)
        {
            include = _includeHostAsVoter;
        }

        await Clients.Caller.SendAsync("SyncIncludeHost", include);
    }

    public async Task GetMyVote()
    {
        string voterId = ResolveVoterId();
        string? myVote = null;

        lock (_lock)
        {
            if (_voters.TryGetValue(voterId, out var state))
            {
                myVote = VoteIndexToString(state.VoteIndex);
            }
        }

        await Clients.Caller.SendAsync("SyncMyVote", myVote);
    }

    private static string? VoteIndexToString(int? index) => index switch
    {
        0 => "Yes",
        1 => "No",
        _ => null
    };

    private string ResolveVoterId()
    {
        var httpContext = Context.GetHttpContext();
        if (httpContext is not null)
        {
            if (httpContext.Request.Cookies.TryGetValue(VoterCookieName, out var cookieId) &&
                !string.IsNullOrWhiteSpace(cookieId))
            {
                return cookieId;
            }

            if (httpContext.Items.TryGetValue(VoterCookieName, out var itemId) &&
                itemId is string itemVoterId &&
                !string.IsNullOrWhiteSpace(itemVoterId))
            {
                return itemVoterId;
            }
        }

        return Context.ConnectionId;
    }

    private async Task ExpireVoteAfterTtlAsync(string voterId, CancellationTokenSource cts)
    {
        try
        {
            await Task.Delay(VoteTtl, cts.Token);
        }
        catch (OperationCanceledException)
        {
            return;
        }

        int[]? votesSnapshot = null;

        lock (_lock)
        {
            if (_voters.TryGetValue(voterId, out var state) &&
                ReferenceEquals(state.ExpiryCts, cts) &&
                state.ActiveConnections.Count == 0)
            {
                if (state.VoteIndex is int oldIndex)
                {
                    _votes[oldIndex] = Math.Max(0, _votes[oldIndex] - 1);
                    votesSnapshot = (int[])_votes.Clone();
                }

                state.ExpiryCts = null;
                _voters.Remove(voterId);
            }

            cts.Dispose();
        }

        if (votesSnapshot is not null)
        {
            Console.WriteLine($"Expired vote for inactive voter {voterId}. Syncing votes: {votesSnapshot[0]}, {votesSnapshot[1]}");
            await hubContext.Clients.All.SendAsync("SyncVotes", votesSnapshot);
        }
    }
}

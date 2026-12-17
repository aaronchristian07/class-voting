import { type HubConnection } from "@microsoft/signalr";
import { castVote, getMyVote, getVotes } from "../services/websocket";
import type { Vote } from "../types/types";
import { useEffect, useState } from "react";

interface VotingPageProps {
    connection: HubConnection | null,
    votes: number[],
    myVote: Vote | null,
}

const VotingPage = ({ connection, votes, myVote }: VotingPageProps) => {
    const [desc, setDesc] = useState<string>("");

    const Yes: Vote = "Yes";
    const No: Vote = "No";

    useEffect(() => {
        if (!connection) return;
        void getVotes(connection);
        void getMyVote(connection);
    }, [connection]);

    return (
        <div>
            <h2>Voting</h2>
            <p>Voting session title</p>
            <p>Your vote: {myVote ?? "None"}</p>

            <div className="button-list">
                <button
                    aria-pressed={myVote === Yes}
                    onClick={() => castVote(connection, { vote: Yes, desc: desc })}
                >
                    Yes{myVote === Yes ? " (Selected)" : ""}
                </button>
                <button
                    aria-pressed={myVote === No}
                    onClick={() => castVote(connection, { vote: No, desc: desc })}
                >
                    No{myVote === No ? " (Selected)" : ""}
                </button>
            </div>

            <textarea name="vote-note" id="" onChange={(e) => setDesc(e.target.value)}></textarea>

            <br />
            <h4>Results</h4>
            <p>Yes: {votes[0]} | No: {votes[1]}</p>
        </div>
    )
}

export default VotingPage;
import { type HubConnection } from "@microsoft/signalr";
import { castVote, getVotes } from "../services/websocket";
import type { Vote } from "../types/types";
import { useEffect, useState } from "react";

interface VotingPageProps {
    connection: HubConnection | null,
    votes: number[],
}

const VotingPage = ({ connection, votes }: VotingPageProps) => {
    const [desc, setDesc] = useState<string>("");

    const Yes: Vote = "Yes";
    const No: Vote = "No";

    useEffect(() => {
        if (!connection) return;
        getVotes(connection);
    }, [connection]);

    return (
        <div>
            <h2>Voting</h2>
            <p>Voting session title</p>

            <div className="button-list">
                <button onClick={() => castVote(connection, { vote: Yes, desc: desc })}>Yes</button>
                <button onClick={() => castVote(connection, { vote: No, desc: desc })}>No</button>
            </div>

            <textarea name="vote-note" id="" onChange={(e) => setDesc(e.target.value)}></textarea>

            <br />
            <h4>Results</h4>
            <p>Yes: {votes[0]} | No: {votes[1]}</p>
        </div>
    )
}

export default VotingPage;
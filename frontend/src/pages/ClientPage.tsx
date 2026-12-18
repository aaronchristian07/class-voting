import { useEffect, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import LoadingPage from "./LoadingPage";
import VotingPage from "./VotingPage";
import { createVoteConnection, getMyVote, getSessionState } from "../services/websocket";
import type { SessionState, Vote } from "../types/types";

const ClientPage = () => {
    const [currentState, setCurrentState] = useState<SessionState>("Loading");
    const [votes, setVotes] = useState<number[]>([0, 0]);
    const [myVote, setMyVote] = useState<Vote | null>(null);
    const [connection, setConnection] = useState<HubConnection | null>(null);

    useEffect(() => {
        let disposed = false;
        const conn = createVoteConnection();

        const handleSyncVotes = (data: number[]) => {
            if (!disposed) {
                console.log("Vote submitted!");
                setVotes(data);
            }
        };

        const handleSyncSessionState = (state: SessionState) => {
            if (!disposed) {
                setCurrentState(state);
            }
        };

        const handleSyncMyVote = (vote: Vote | null) => {
            if (!disposed) {
                setMyVote(vote);
            }
        };

        const handleReconnected = () => {
            if (!disposed) {
                void getSessionState(conn);
                void getMyVote(conn);
            }
        };

        conn.on("SyncVotes", handleSyncVotes);
        conn.on("SyncSessionState", handleSyncSessionState);
        conn.on("SyncMyVote", handleSyncMyVote);
        conn.onreconnected(handleReconnected);

        conn.start()
            .then(() => {
                if (!disposed) {
                    setConnection(conn);
                    void getSessionState(conn);
                    void getMyVote(conn);
                }
            })
            .catch((e) => console.error("Connection failed: ", e));

        return () => {
            disposed = true;
            conn.off("SyncVotes", handleSyncVotes);
            conn.off("SyncSessionState", handleSyncSessionState);
            conn.off("SyncMyVote", handleSyncMyVote);
            void conn.stop();
        };
    }, []);

    return (
        <div>
            {currentState === "Loading"
                ? (
                    <LoadingPage />
                )
                : (
                    <div>
                        <h2>Voting</h2>
                        <p>Voting session title</p>
                        <VotingPage connection={connection} votes={votes} myVote={myVote} />
                    </div>
                )
            }
        </div>
    )
}

export default ClientPage;
import { useEffect, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import LoadingPage from "./LoadingPage";
import VotingPage from "./VotingPage";
import { createVoteConnection, getSessionState } from "../services/websocket";
import type { SessionState } from "../types/types";

const ClientPage = () => {
    const [currentState, setCurrentState] = useState<SessionState>("Loading");
    const [votes, setVotes] = useState<number[]>([0, 0]);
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

        const handleReconnected = () => {
            if (!disposed) {
                void getSessionState(conn);
            }
        };

        conn.on("SyncVotes", handleSyncVotes);
        conn.on("SyncSessionState", handleSyncSessionState);
        conn.onreconnected(handleReconnected);

        conn.start()
            .then(() => {
                if (!disposed) {
                    setConnection(conn);
                    void getSessionState(conn);
                }
            })
            .catch((e) => console.error("Connection failed: ", e));

        return () => {
            disposed = true;
            conn.off("SyncVotes", handleSyncVotes);
            conn.off("SyncSessionState", handleSyncSessionState);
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
                    <VotingPage connection={connection} votes={votes} />
                )
            }
        </div>
    )
}

export default ClientPage;
import { useEffect, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import {
    createVoteConnection,
    getSessionState,
    getVotes,
    toggleSessionState,
} from "../services/websocket";
import type { SessionState } from "../types/types";

const HostPage = () => {
    const [sessionState, setSessionState] = useState<SessionState>("Loading");
    const [votes, setVotes] = useState<number[]>([0, 0]);
    const [connection, setConnection] = useState<HubConnection | null>(null);
    const [isConnected, setIsConnected] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let disposed = false;
        const conn = createVoteConnection();

        const handleSyncVotes = (data: number[]) => {
            if (!disposed) {
                setVotes(data);
            }
        };

        const handleSyncSessionState = (state: SessionState) => {
            if (!disposed) {
                setSessionState(state);
            }
        };

        const handleReconnecting = () => {
            if (!disposed) {
                setIsConnected(false);
            }
        };

        const handleReconnected = () => {
            if (!disposed) {
                setIsConnected(true);
                void getSessionState(conn);
                void getVotes(conn);
            }
        };

        const handleClose = () => {
            if (!disposed) {
                setIsConnected(false);
            }
        };

        conn.on("SyncVotes", handleSyncVotes);
        conn.on("SyncSessionState", handleSyncSessionState);
        conn.onreconnecting(handleReconnecting);
        conn.onreconnected(handleReconnected);
        conn.onclose(handleClose);

        conn.start()
            .then(() => {
                if (!disposed) {
                    setConnection(conn);
                    setIsConnected(true);
                    setError(null);
                    void getSessionState(conn);
                    void getVotes(conn);
                }
            })
            .catch((e) => {
                console.error("Host connection failed: ", e);
                if (!disposed) {
                    setError("Failed to connect to vote hub.");
                }
            });

        return () => {
            disposed = true;
            conn.off("SyncVotes", handleSyncVotes);
            conn.off("SyncSessionState", handleSyncSessionState);
            void conn.stop();
        };
    }, []);

    const yesVotes = votes[0] ?? 0;
    const noVotes = votes[1] ?? 0;
    const totalVotes = yesVotes + noVotes;

    return (
        <div>
            <h2>Host Dashboard</h2>
            <p>Status: {error ? error : isConnected ? "Connected" : "Connecting..."}</p>

            {sessionState === "Loading" ? (
                <div>
                    <h3>Session Settings</h3>
                    <p>Configure your session settings here before starting.</p>
                    <button
                        disabled={!isConnected}
                        onClick={() => void toggleSessionState(connection)}
                    >
                        Start Session
                    </button>
                </div>
            ) : (
                <div>
                    <h4>Results (Total: {totalVotes})</h4>
                    <p>Yes: {yesVotes} | No: {noVotes}</p>
                    <button
                        disabled={!isConnected}
                        onClick={() => void toggleSessionState(connection)}
                    >
                        Return to Settings
                    </button>
                </div>
            )}
        </div>
    );
};

export default HostPage;

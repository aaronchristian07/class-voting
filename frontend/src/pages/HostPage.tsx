import { useEffect, useState } from "react";
import { createVoteConnection, getVotes } from "../services/websocket";

const HostPage = () => {
    const [votes, setVotes] = useState<number[]>([0, 0]);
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

        const handleReconnecting = () => {
            if (!disposed) {
                setIsConnected(false);
            }
        };

        const handleReconnected = () => {
            if (!disposed) {
                setIsConnected(true);
                void getVotes(conn);
            }
        };

        const handleClose = () => {
            if (!disposed) {
                setIsConnected(false);
            }
        };

        conn.on("SyncVotes", handleSyncVotes);
        conn.onreconnecting(handleReconnecting);
        conn.onreconnected(handleReconnected);
        conn.onclose(handleClose);

        conn.start()
            .then(() => {
                if (!disposed) {
                    setIsConnected(true);
                    setError(null);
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

            <div>
                <h4>Results (Total: {totalVotes})</h4>
                <p>Yes: {yesVotes} | No: {noVotes}</p>
            </div>
        </div>
    );
};

export default HostPage;

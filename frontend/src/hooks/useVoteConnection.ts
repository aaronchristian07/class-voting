import { useEffect, useRef, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import {
    createVoteConnection,
    getComments,
    getSessionState,
} from "../services/websocket";
import type { Comment, SessionState, Vote } from "../types/types";

export interface UseVoteConnectionOptions {
    registerExtraHandlers?: (
        conn: HubConnection,
        isDisposed: () => boolean,
    ) => () => void;
    onConnected?: (conn: HubConnection) => void;
    onReconnected?: (conn: HubConnection) => void;
    onSessionState?: (state: SessionState) => void;
}

export const useVoteConnection = (options: UseVoteConnectionOptions = {}) => {
    const [sessionState, setSessionState] = useState<SessionState>("Loading");
    const [votes, setVotes] = useState<number[]>([0, 0]);
    const [myVote, setMyVote] = useState<Vote | null>(null);
    const [connection, setConnection] = useState<HubConnection | null>(null);
    const [isConnected, setIsConnected] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [comments, setComments] = useState<Record<string, Comment>>({});

    const optionsRef = useRef(options);
    useEffect(() => {
        optionsRef.current = options;
    });

    useEffect(() => {
        let disposed = false;
        const isDisposed = () => disposed;
        const conn = createVoteConnection();

        const handleSyncVotes = (data: number[]) => {
            if (!disposed) {
                setVotes(data);
            }
        };

        const handleSyncSessionState = (state: SessionState) => {
            if (!disposed) {
                setSessionState(state);
                optionsRef.current.onSessionState?.(state);
            }
        };

        const handleSyncMyVote = (vote: Vote | null) => {
            if (!disposed) {
                setMyVote(vote);
            }
        };

        const handleSyncComments = (data: Comment) => {
            if (!disposed) {
                setComments((prev) => ({
                    ...prev,
                    [data.voterId]: data,
                }));
            }
        };

        const handleSyncAllComments = (data: Comment[]) => {
            if (!disposed) {
                setComments(Object.fromEntries(data.map((c) => [c.voterId, c])));
            }
        };

        const handleSyncDeleteComment = (voterId: string) => {
            if (!disposed) {
                setComments((prev) => {
                    const next = { ...prev };
                    delete next[voterId];
                    return next;
                });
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
                optionsRef.current.onReconnected?.(conn);
            }
        };

        const handleClose = () => {
            if (!disposed) {
                setIsConnected(false);
            }
        };

        conn.on("SyncVotes", handleSyncVotes);
        conn.on("SyncSessionState", handleSyncSessionState);
        conn.on("SyncMyVote", handleSyncMyVote);
        conn.on("SyncComments", handleSyncComments);
        conn.on("SyncAllComments", handleSyncAllComments);
        conn.on("SyncDeleteComment", handleSyncDeleteComment);

        const cleanupExtraHandlers = optionsRef.current.registerExtraHandlers?.(
            conn,
            isDisposed,
        );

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
                    void getComments(conn);
                    optionsRef.current.onConnected?.(conn);
                }
            })
            .catch((e) => {
                console.error("Connection failed: ", e);
                if (!disposed) {
                    setError("Failed to connect to vote hub.");
                }
            });

        return () => {
            disposed = true;
            conn.off("SyncVotes", handleSyncVotes);
            conn.off("SyncSessionState", handleSyncSessionState);
            conn.off("SyncMyVote", handleSyncMyVote);
            conn.off("SyncComments", handleSyncComments);
            conn.off("SyncAllComments", handleSyncAllComments);
            conn.off("SyncDeleteComment", handleSyncDeleteComment);
            cleanupExtraHandlers?.();
            void conn.stop();
        };
    }, []);

    return {
        connection,
        isConnected,
        error,
        setError,
        sessionState,
        votes,
        myVote,
        comments,
    };
};

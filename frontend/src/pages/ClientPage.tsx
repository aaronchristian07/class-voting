import { useEffect, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import LoadingPage from "./LoadingPage";
import VotingPage from "./VotingPage";
import { createVoteConnection, getComments, getMyVote, getSessionState } from "../services/websocket";
import type { Comment, SessionState, Vote } from "../types/types";

const ClientPage = () => {
    const [currentState, setCurrentState] = useState<SessionState>("Loading");
    const [votes, setVotes] = useState<number[]>([0, 0]);
    const [myVote, setMyVote] = useState<Vote | null>(null);
    const [connection, setConnection] = useState<HubConnection | null>(null);
    const [comments, setComments] = useState<Record<string, Comment>>({});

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
                setCurrentState(state);
            }
        };

        const handleSyncMyVote = (vote: Vote | null) => {
            if (!disposed) {
                setMyVote(vote);
            }
        };

        const handleSyncComments = (data: Comment) => {
            if (!disposed) {
                setComments(prev => ({
                    ...prev,
                    [data.voterId]: data,
                }))
            }
        }

        const handleSyncAllComments = (data: Comment[]) => {
            if (!disposed) {
                setComments(Object.fromEntries(data.map(c => [c.voterId, c])));
            }
        }

        const handleSyncDeleteComment = (voterId: string) => {
            if (!disposed) {
                  setComments(prev => {
                    const { [voterId]: _, ...rest } = prev;
                    return rest;
                });
            }
        }

        const handleReconnected = () => {
            if (!disposed) {
                void getSessionState(conn);
                void getMyVote(conn);
            }
        };

        conn.on("SyncVotes", handleSyncVotes);
        conn.on("SyncSessionState", handleSyncSessionState);
        conn.on("SyncMyVote", handleSyncMyVote);
        conn.on("SyncComments", handleSyncComments);
        conn.on("SyncAllComments", handleSyncAllComments);
        conn.on("SyncDeleteComment", handleSyncDeleteComment);
        conn.onreconnected(handleReconnected);

        conn.start()
            .then(() => {
                if (!disposed) {
                    setConnection(conn);
                    void getSessionState(conn);
                    void getMyVote(conn);
                    void getComments(conn);
                }
            })
            .catch((e) => console.error("Connection failed: ", e));

        return () => {
            disposed = true;
            conn.off("SyncVotes", handleSyncVotes);
            conn.off("SyncSessionState", handleSyncSessionState);
            conn.off("SyncMyVote", handleSyncMyVote);
            conn.off("SyncComments", handleSyncComments);
            conn.off("SyncAllComments", handleSyncAllComments);
            conn.off("SyncDeleteComment", handleSyncDeleteComment);
            void conn.stop();
        };
    }, []);

    const list = Object.values(comments).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt));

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
                        <hr />
                        {list.length > 0 ? (list.map((el) => (
                            <div id={el.voterId}>
                                <p><u>{el.voterId}</u></p>
                                <p>{el.text}</p>
                                <p><i>Created at: {el.createdAt}</i></p>
                            </div>
                        ))) : (
                            <p>No comments published yet.</p>
                        )}
                    </div>
                )
            }
        </div>
    )
}

export default ClientPage;
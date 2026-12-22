import { useEffect, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import {
    createVoteConnection,
    getComments,
    getDefaultVote,
    getIncludeHost,
    getSessionState,
    getVotes,
    setDefaultVote,
    setIncludeHost,
    toggleSessionState,
} from "../services/websocket";
import type { Comment, SessionState, Vote } from "../types/types";
import VotingPage from "./VotingPage";
import { logoutApi } from "../api/auth";
import { useNavigate } from "react-router";

const HostPage = () => {
    const navigate = useNavigate();
    
    const [sessionState, setSessionState] = useState<SessionState>("Loading");
    const [showFinalResults, setShowFinalResults] = useState<boolean>(false);
    const [votes, setVotes] = useState<number[]>([0, 0]);
    const [myVote, setMyVote] = useState<Vote | null>(null);
    const [finalVotes, setFinalVotes] = useState<number[]>([0, 0]);
    const [defaultVoteOption, setDefaultVoteOption] = useState<Vote | null>(null);
    const [includeHostOption, setIncludeHostOption] = useState<boolean>(false);
    const [connection, setConnection] = useState<HubConnection | null>(null);
    const [isConnected, setIsConnected] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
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
                setSessionState(state);
                if (state === "Ongoing") {
                    setShowFinalResults(false);
                }
            }
        };

        const handleSyncDefaultVote = (vote: Vote | null) => {
            if (!disposed) {
                setDefaultVoteOption(vote);
            }
        };

        const handleSyncIncludeHost = (include: boolean) => {
            if (!disposed) {
                setIncludeHostOption(include);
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

        const handleReconnecting = () => {
            if (!disposed) {
                setIsConnected(false);
            }
        };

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
                setIsConnected(true);
                void getSessionState(conn);
                void getVotes(conn);
                void getDefaultVote(conn);
            }
        };

        const handleClose = () => {
            if (!disposed) {
                setIsConnected(false);
            }
        };

        conn.on("SyncVotes", handleSyncVotes);
        conn.on("SyncSessionState", handleSyncSessionState);
        conn.on("SyncDefaultVote", handleSyncDefaultVote);
        conn.on("SyncIncludeHost", handleSyncIncludeHost);
        conn.on("SyncMyVote", handleSyncMyVote);
        conn.on("SyncComments", handleSyncComments);
        conn.on("SyncAllComments", handleSyncAllComments);
        conn.on("SyncDeleteComment", handleSyncDeleteComment);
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
                    void getComments(conn);
                    void getDefaultVote(conn);
                    void getIncludeHost(conn);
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
            conn.off("SyncMyVote", handleSyncMyVote);
            conn.off("SyncSessionState", handleSyncSessionState);
            conn.off("SyncDefaultVote", handleSyncDefaultVote);
            conn.off("SyncComments", handleSyncComments);
            conn.off("SyncAllComments", handleSyncAllComments);
            conn.off("SyncIncludeHost", handleSyncIncludeHost);
            conn.off("SyncDeleteComment", handleSyncDeleteComment);
            void conn.stop();
        };
    }, []);

    const yesVotes = votes[0] ?? 0;
    const noVotes = votes[1] ?? 0;
    const totalVotes = yesVotes + noVotes;

    const finalYesVotes = finalVotes[0] ?? 0;
    const finalNoVotes = finalVotes[1] ?? 0;
    const finalTotalVotes = finalYesVotes + finalNoVotes;

    const handleDefaultVoteChange = (nextVote: Vote | null) => {
        setDefaultVoteOption(nextVote);
        void setDefaultVote(connection, nextVote);
    };

    const handleIncludeHostChange = (include: boolean) => {
        setIncludeHostOption(include);
        void setIncludeHost(connection, include);
    };

    const handleEndSession = () => {
        setFinalVotes(votes);
        setShowFinalResults(true);
        void toggleSessionState(connection);
    };

    const handleLogout = async () => {
        try {
            if (loading) return;
            setLoading(true);
            await logoutApi();
            navigate('/auth/login');
        } catch (e) {
            setError(e instanceof Error ? e.message : "Logout failed");
        } finally {
            setLoading(false);
        }
    }

    const list = Object.values(comments).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt));

    return (
        <div>
            <h2>Host Dashboard</h2>
            <p>Status: {error ? error : isConnected ? "Connected" : "Connecting..."}</p>

            {sessionState === "Ongoing" ? (
                <div>
                    <h4>Results (Total: {totalVotes})</h4>
                    <p>Yes: {yesVotes} | No: {noVotes}</p>
                    {includeHostOption ? (
                        <VotingPage connection={connection} votes={votes} myVote={myVote} />
                    ) : (
                        <></>
                    )}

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

                    <button
                        disabled={!isConnected}
                        onClick={handleEndSession}
                    >
                        End Session
                    </button>
                </div>
            ) : showFinalResults ? (
                <div>
                    <h4>Final Votes (Total: {finalTotalVotes})</h4>
                    <p>Yes: {finalYesVotes} | No: {finalNoVotes}</p>
                    <button onClick={() => setShowFinalResults(false)}>
                        Return to Settings
                    </button>
                </div>
            ) : (
                <div>
                    <h3>Session Settings</h3>
                    <fieldset disabled={!isConnected}>
                        <legend>Default Vote</legend>
                        <label>Default Vote on Connect</label>
                        <br />
                        <label>
                            <input
                                type="radio"
                                name="default-vote"
                                checked={defaultVoteOption === null}
                                onChange={() => handleDefaultVoteChange(null)}
                            />
                            None
                        </label>
                        <label>
                            <input
                                type="radio"
                                name="default-vote"
                                checked={defaultVoteOption === "Yes"}
                                onChange={() => handleDefaultVoteChange("Yes")}
                            />
                            Yes
                        </label>
                        <label>
                            <input
                                type="radio"
                                name="default-vote"
                                checked={defaultVoteOption === "No"}
                                onChange={() => handleDefaultVoteChange("No")}
                            />
                            No
                        </label>
                        <br />
                        <br />
                        <label>Include Host as Voter</label>
                        <br />
                        <label>
                            <input
                                type="radio"
                                name="include-host"
                                checked={includeHostOption}
                                onChange={() => handleIncludeHostChange(true)}
                            />
                            Yes
                        </label>
                        <label>
                            <input
                                type="radio"
                                name="include-host"
                                checked={!includeHostOption}
                                onChange={() => handleIncludeHostChange(false)}
                            />
                            No
                        </label>
                    </fieldset>

                    <button
                        disabled={!isConnected}
                        onClick={() => void toggleSessionState(connection)}
                    >
                        Start Session
                    </button>
                    <br />
                    <button onClick={handleLogout}>Logout</button>
                </div>
            )}
        </div>
    );
};

export default HostPage;

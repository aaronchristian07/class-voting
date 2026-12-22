import { useState } from "react";
import {
    setDefaultVote,
    setIncludeHost,
    toggleSessionState,
} from "../services/websocket";
import type { Vote } from "../types/types";
import VotingPage from "./VotingPage";
import CommentList from "../components/CommentList";
import { useHostVoteConnection } from "../hooks/useHostVoteConnection";
import { logoutApi } from "../api/auth";
import { useNavigate } from "react-router";

const HostPage = () => {
    const navigate = useNavigate();

    const [showFinalResults, setShowFinalResults] = useState<boolean>(false);
    const [finalVotes, setFinalVotes] = useState<number[]>([0, 0]);
    const [loading, setLoading] = useState<boolean>(false);

    const {
        connection,
        isConnected,
        error,
        setError,
        sessionState,
        votes,
        myVote,
        comments,
        defaultVoteOption,
        setDefaultVoteOption,
        includeHostOption,
        setIncludeHostOption,
    } = useHostVoteConnection({
        onSessionState: (state) => {
            if (state === "Ongoing") {
                setShowFinalResults(false);
            }
        },
    });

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
                    <CommentList comments={comments} />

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

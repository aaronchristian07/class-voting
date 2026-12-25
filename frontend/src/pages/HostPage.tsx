import { useState } from "react";
import {
    setDefaultVote,
    setIncludeHost,
    toggleSessionState,
} from "../services/websocket";
import type { Vote } from "../types/types";
import VotingPage from "./VotingPage";
import CommentList from "../components/CommentList";
import AppShell from "../components/AppShell";
import VoteTally from "../components/VoteTally";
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

    const finalYesVotes = finalVotes[0] ?? 0;
    const finalNoVotes = finalVotes[1] ?? 0;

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
            navigate("/auth/login");
        } catch (e) {
            setError(e instanceof Error ? e.message : "Logout failed");
        } finally {
            setLoading(false);
        }
    };

    const statusVariant = error
        ? "status-pill--error"
        : isConnected
            ? "status-pill--success"
            : "";

    const endSessionButton = (
        <button
            type="button"
            className="btn btn--warm"
            disabled={!isConnected}
            onClick={handleEndSession}
        >
            End Session
        </button>
    );

    return (
        <AppShell
            width="wide"
            headerActions={
                <>
                    <span className={`status-pill ${statusVariant}`}>
                        <span className="status-dot" aria-hidden="true" />
                        <span>
                            Status:{" "}
                            {error ? error : isConnected ? "Connected" : "Connecting..."}
                        </span>
                    </span>
                    <button
                        type="button"
                        className="btn btn--sm"
                        disabled={loading}
                        onClick={handleLogout}
                    >
                        Logout
                    </button>
                </>
            }
        >
            <div className="stack">
                {sessionState === "Ongoing" ? (
                    <div className="stack">
                        <div className="page-header" style={{ marginBottom: 0 }}>
                            <h2 className="page-title">Voting</h2>
                            <p className="page-subtitle">
                                {includeHostOption
                                    ? "Cast your vote, publish a comment, and view live votes and comments from the class."
                                    : "View live votes and published comments from the class."}
                            </p>
                        </div>

                        {includeHostOption ? (
                            <VotingPage
                                connection={connection}
                                votes={votes}
                                myVote={myVote}
                                resultsAction={endSessionButton}
                            />
                        ) : (
                            <div className="card stack">
                                <VoteTally
                                    title="Results"
                                    yesVotes={yesVotes}
                                    noVotes={noVotes}
                                />

                                <div className="btn-row">{endSessionButton}</div>
                            </div>
                        )}

                        <CommentList comments={comments} />
                    </div>
                ) : showFinalResults ? (
                    <div className="stack">
                        <div className="page-header" style={{ marginBottom: 0 }}>
                            <h2 className="page-title">Results</h2>
                            <p className="page-subtitle">
                                The final tally of the class votes.
                            </p>
                        </div>

                        <div className="card stack">
                            <VoteTally
                                title="Final Votes"
                                yesVotes={finalYesVotes}
                                noVotes={finalNoVotes}
                            />

                            <div className="btn-row">
                                <button
                                    type="button"
                                    className="btn btn--primary"
                                    onClick={() => setShowFinalResults(false)}
                                >
                                    Return to Settings
                                </button>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="stack">
                        <div className="page-header" style={{ marginBottom: 0 }}>
                            <h2 className="page-title">Settings</h2>
                            <p className="page-subtitle">
                                Configure options for the class voting session.
                            </p>
                        </div>

                        <div className="card stack">
                            <h3 className="section-title" style={{ marginBottom: 0 }}>
                                Session Settings
                            </h3>

                        <fieldset
                            className="settings-fieldset"
                            disabled={!isConnected}
                        >
                            <legend className="sr-only">Default Vote</legend>

                            <div className="field">
                                <span className="field-label">
                                    Default Vote on Connect
                                </span>
                                <div className="radio-group">
                                    <label className="radio-chip">
                                        <input
                                            type="radio"
                                            name="default-vote"
                                            checked={defaultVoteOption === null}
                                            onChange={() =>
                                                handleDefaultVoteChange(null)
                                            }
                                        />
                                        <span>None</span>
                                    </label>
                                    <label className="radio-chip">
                                        <input
                                            type="radio"
                                            name="default-vote"
                                            checked={defaultVoteOption === "Yes"}
                                            onChange={() =>
                                                handleDefaultVoteChange("Yes")
                                            }
                                        />
                                        <span>Yes</span>
                                    </label>
                                    <label className="radio-chip">
                                        <input
                                            type="radio"
                                            name="default-vote"
                                            checked={defaultVoteOption === "No"}
                                            onChange={() =>
                                                handleDefaultVoteChange("No")
                                            }
                                        />
                                        <span>No</span>
                                    </label>
                                </div>
                            </div>

                            <div className="field">
                                <span className="field-label">
                                    Include Host as Voter
                                </span>
                                <div className="radio-group">
                                    <label className="radio-chip">
                                        <input
                                            type="radio"
                                            name="include-host"
                                            checked={includeHostOption}
                                            onChange={() =>
                                                handleIncludeHostChange(true)
                                            }
                                        />
                                        <span>Yes</span>
                                    </label>
                                    <label className="radio-chip">
                                        <input
                                            type="radio"
                                            name="include-host"
                                            checked={!includeHostOption}
                                            onChange={() =>
                                                handleIncludeHostChange(false)
                                            }
                                        />
                                        <span>No</span>
                                    </label>
                                </div>
                            </div>
                        </fieldset>

                            <div className="btn-row">
                                <button
                                    type="button"
                                    className="btn btn--warm"
                                    disabled={!isConnected}
                                    onClick={() => void toggleSessionState(connection)}
                                >
                                    Start Session
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppShell>
    );
};

export default HostPage;

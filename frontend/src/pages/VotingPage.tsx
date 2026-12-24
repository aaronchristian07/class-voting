import { type HubConnection } from "@microsoft/signalr";
import {
    castVote,
    deleteComment,
    getMyVote,
    getVotes,
    publishComment,
} from "../services/websocket";
import type { Vote } from "../types/types";
import { useEffect, useState } from "react";
import StatusAlert from "../components/StatusAlert";
import VoteTally from "../components/VoteTally";

interface VotingPageProps {
    connection: HubConnection | null;
    votes: number[];
    myVote: Vote | null;
}

const VotingPage = ({ connection, votes, myVote }: VotingPageProps) => {
    const [comment, setComment] = useState<string>("");
    const [error, setError] = useState<string>("");
    const [success, setSuccess] = useState<string>("");
    const [isPublishing, setIsPublishing] = useState<boolean>(false);
    const [isDeleting, setIsDeleting] = useState<boolean>(false);

    useEffect(() => {
        if (!connection) return;
        void getVotes(connection);
        void getMyVote(connection);
    }, [connection]);

    const scheduleClearFeedback = () => {
        setTimeout(() => {
            setError("");
            setSuccess("");
        }, 2500);
    };

    const handlePublishComment = async () => {
        if (isPublishing) return;
        setIsPublishing(true);
        setError("");
        setSuccess("");

        try {
            const newComment = comment.trim();
            if (newComment === "") {
                setError("Comment cannot be empty!");
                return;
            }
            await publishComment(connection, { text: newComment });
            setSuccess("Note published.");
        } catch (e) {
            setError(
                e instanceof Error
                    ? e.message
                    : "Failed to publish comment. Please try again.",
            );
        } finally {
            scheduleClearFeedback();
            setIsPublishing(false);
        }
    };

    const handleDeleteComment = async () => {
        if (isDeleting) return;
        setIsDeleting(true);
        setError("");
        setSuccess("");

        try {
            await deleteComment(connection);
            setComment("");
            setSuccess("Note deleted.");
        } catch (e) {
            const message = e instanceof Error ? e.message : "";
            setError(
                message.split("HubException: ")[1] ?? "Failed to delete comment.",
            );
        } finally {
            scheduleClearFeedback();
            setIsDeleting(false);
        }
    };

    const yesVotes = votes[0] ?? 0;
    const noVotes = votes[1] ?? 0;

    return (
        <div className="stack">
            <div className="card stack">
                <div className="ballot-status">
                    <span>Cast your ballot</span>
                    <span>
                        Your vote: <strong>{myVote ?? "None"}</strong>
                    </span>
                </div>

                <div className="ballot-grid" role="group" aria-label="Vote options">
                    <button
                        type="button"
                        className="ballot-option"
                        aria-pressed={myVote === "Yes"}
                        onClick={() => castVote(connection, { vote: "Yes" })}
                    >
                        <span>
                            Yes
                            {myVote === "Yes" && (
                                <span className="sr-only"> (Selected)</span>
                            )}
                        </span>
                        <span className="ballot-check" aria-hidden="true">
                            {myVote === "Yes" && (
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            )}
                        </span>
                    </button>

                    <button
                        type="button"
                        className="ballot-option"
                        aria-pressed={myVote === "No"}
                        onClick={() => castVote(connection, { vote: "No" })}
                    >
                        <span>
                            No
                            {myVote === "No" && (
                                <span className="sr-only"> (Selected)</span>
                            )}
                        </span>
                        <span className="ballot-check" aria-hidden="true">
                            {myVote === "No" && (
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            )}
                        </span>
                    </button>
                </div>
            </div>

            <div className="card">
                <VoteTally title="Results" yesVotes={yesVotes} noVotes={noVotes} />
            </div>

            <div className="card stack">
                <div className="field">
                    <label htmlFor="vote-note" className="field-label">
                        Share a note with the class
                    </label>
                    <textarea
                        name="vote-note"
                        id="vote-note"
                        className="textarea"
                        placeholder="Add reasoning or a question (optional)..."
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                    />
                </div>

                <StatusAlert variant="error" message={error} />
                <StatusAlert variant="success" message={success} />

                <div className="btn-row">
                    <button
                        type="button"
                        className="btn btn--warm"
                        disabled={isPublishing}
                        onClick={handlePublishComment}
                    >
                        {isPublishing ? "Publishing..." : "Publish"}
                    </button>
                    <button
                        type="button"
                        className="btn"
                        disabled={isDeleting}
                        onClick={handleDeleteComment}
                    >
                        {isDeleting ? "Deleting..." : "Delete"}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VotingPage;

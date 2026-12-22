import { type HubConnection } from "@microsoft/signalr";
import { castVote, deleteComment, getMyVote, getVotes, publishComment } from "../services/websocket";
import type { Vote } from "../types/types";
import { useEffect, useState } from "react";

interface VotingPageProps {
    connection: HubConnection | null,
    votes: number[],
    myVote: Vote | null,
}

const VotingPage = ({ connection, votes, myVote }: VotingPageProps) => {
    const [comment, setComment] = useState<string>("");
    const [error, setError] = useState<string>("");
    const [isPublishing, setIsPublishing] = useState<boolean>(false);
    const [isDeleting, setIsDeleting] = useState<boolean>(false);

    const Yes: Vote = "Yes";
    const No: Vote = "No";

    useEffect(() => {
        if (!connection) return;
        void getVotes(connection);
        void getMyVote(connection);
    }, [connection]);
    
    const handlePublishComment = async () => {
        if (isPublishing) return;
        setIsPublishing(true);
        
        try {
            const newComment = comment.trim();
            if (newComment === '') {
                setError('Comment cannot be empty!');
                return;
            }
            await publishComment(connection, { text: newComment });
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Failed to publish comment. Please try again.')
        } finally {
            resetComment();
            setIsPublishing(false);
        }
    }
    
    const handleDeleteComment = async () => {
        if (isDeleting) return;
        setIsDeleting(true);
        
        try {
            await deleteComment(connection);
        } catch (e) {
            const message = e instanceof Error ? e.message : "";
            setError(message.split("HubException: ")[1] ?? "Failed to delete comment.");
        } finally {
            resetComment();
            setIsDeleting(false);
        }
    }

    const resetComment = async() => {
        setTimeout(() => {
            if (!isPublishing) setError('');
        }, 2000)
    }

    return (
        <div>
            <p>Your vote: {myVote ?? "None"}</p>

            <div className="button-list">
                <button
                    aria-pressed={myVote === Yes}
                    onClick={() => castVote(connection, { vote: Yes })}
                >
                    Yes{myVote === Yes ? " (Selected)" : ""}
                </button>
                <button
                    aria-pressed={myVote === No}
                    onClick={() => castVote(connection, { vote: No })}
                >
                    No{myVote === No ? " (Selected)" : ""}
                </button>
            </div>

            <textarea name="vote-note" id="" onChange={(e) => setComment(e.target.value)}></textarea><br />
            <button onClick={handlePublishComment}>Publish</button>
            <button onClick={handleDeleteComment}>Delete</button>
            
            <p>{error !== '' ? (
                error
            ) : (
                ''
            )}</p>

            <br />
            <br />
            <h4>Results</h4>
            <p>Yes: {votes[0]} | No: {votes[1]}</p>
        </div>
    )
}

export default VotingPage;
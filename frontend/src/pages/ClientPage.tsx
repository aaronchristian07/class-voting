import LoadingPage from "./LoadingPage";
import VotingPage from "./VotingPage";
import CommentList from "../components/CommentList";
import AppShell from "../components/AppShell";
import { useVoteConnection } from "../hooks/useVoteConnection";
import { getMyVote } from "../services/websocket";

const ClientPage = () => {
    const {
        sessionState: currentState,
        votes,
        myVote,
        connection,
        comments,
    } = useVoteConnection({
        onConnected: (conn) => void getMyVote(conn),
        onReconnected: (conn) => void getMyVote(conn),
    });

    // TODO: Replace with publicVotes / publicComments state once implemented.
    // const votingSubtitle =
    //     publicVotes && publicComments
    //         ? "Cast your vote, publish a comment, and view live votes and comments from the class."
    //         : !publicVotes && publicComments
    //           ? "Cast your vote, publish a comment, and view live comments from the class."
    //           : publicVotes && !publicComments
    //             ? "Cast your vote, publish a comment, and view live votes from the class."
    //             : "Cast your vote and publish a comment.";
    const votingSubtitle =
        "Cast your vote, publish a comment, and view live votes and comments from the class.";

    return (
        <AppShell>
            {currentState === "Loading" ? (
                <LoadingPage />
            ) : (
                <div className="stack">
                    <div className="page-header" style={{ marginBottom: 0 }}>
                        <h2 className="page-title">Voting</h2>
                        <p className="page-subtitle">{votingSubtitle}</p>
                    </div>

                    <VotingPage
                        connection={connection}
                        votes={votes}
                        myVote={myVote}
                    />

                    <CommentList comments={comments} />
                </div>
            )}
        </AppShell>
    );
};

export default ClientPage;

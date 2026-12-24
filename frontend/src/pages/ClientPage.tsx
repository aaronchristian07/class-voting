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

    return (
        <AppShell>
            {currentState === "Loading" ? (
                <LoadingPage />
            ) : (
                <div className="stack">
                    <div className="page-header" style={{ marginBottom: 0 }}>
                        <h2 className="page-title">Voting</h2>
                        <p className="page-subtitle">Voting page</p>
                    </div>

                    <VotingPage
                        connection={connection}
                        votes={votes}
                        myVote={myVote}
                    />

                    <hr className="divider" />

                    <CommentList comments={comments} />
                </div>
            )}
        </AppShell>
    );
};

export default ClientPage;

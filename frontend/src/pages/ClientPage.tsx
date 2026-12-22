import LoadingPage from "./LoadingPage";
import VotingPage from "./VotingPage";
import CommentList from "../components/CommentList";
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
                        <CommentList comments={comments} />
                    </div>
                )
            }
        </div>
    );
};

export default ClientPage;
import { useEffect, useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import LoadingPage from "./LoadingPage";
import VotingPage from "./VotingPage";
import { createVoteConnection } from "../services/websocket";

const State = {
    Voting: "Voting",
    Loading: "Loading"
} as const;

type State = typeof State[keyof typeof State];

const ClientPage = () => {
    const [currentState, setCurrentState] = useState<State>(State.Loading);
    const [votes, setVotes] = useState<number[]>([0, 0]);
    const [connection, setConnection] = useState<HubConnection | null>(null);

    useEffect(() => {
        let disposed = false;
        const conn = createVoteConnection();

        const handleSubmitVote = (data: number[]) => {
            console.log("Vote submitted!");
            setVotes(data);
        };

        conn.on("SubmitVote", handleSubmitVote);

        conn.start()
            .then(() => {
                if (!disposed) {
                    setConnection(conn);
                }
            })
            .catch((e) => console.error("Connection failed: ", e));

        return () => {
            disposed = true;
            conn.off("SubmitVote", handleSubmitVote);
            void conn.stop();
        };
    }, []);

    const toggleState = () => {
        if (currentState === State.Loading) {
            setCurrentState(State.Voting);
        } else {
            setCurrentState(State.Loading);
        }
    }

    return (
        <div>
            {currentState === State.Loading
                ? (
                    <LoadingPage />
                )
                : (
                    <VotingPage connection={connection} votes={votes} />
                )
            }

            <button onClick={toggleState}>Toggle State</button>
        </div>
    )
}

export default ClientPage;
import { useState } from "react";
import type { HubConnection } from "@microsoft/signalr";
import {
    getComments,
    getDefaultVote,
    getIncludeHost,
    getVotes,
} from "../services/websocket";
import type { SessionState, Vote } from "../types/types";
import { useVoteConnection } from "./useVoteConnection";

export interface UseHostVoteConnectionOptions {
    onSessionState?: (state: SessionState) => void;
}

export const useHostVoteConnection = (
    options: UseHostVoteConnectionOptions = {},
) => {
    const [defaultVoteOption, setDefaultVoteOption] = useState<Vote | null>(
        null,
    );
    const [includeHostOption, setIncludeHostOption] = useState<boolean>(false);

    const voteConnection = useVoteConnection({
        onSessionState: options.onSessionState,
        registerExtraHandlers: (conn: HubConnection, isDisposed: () => boolean) => {
            const handleSyncDefaultVote = (vote: Vote | null) => {
                if (!isDisposed()) {
                    setDefaultVoteOption(vote);
                }
            };

            const handleSyncIncludeHost = (include: boolean) => {
                if (!isDisposed()) {
                    setIncludeHostOption(include);
                }
            };

            conn.on("SyncDefaultVote", handleSyncDefaultVote);
            conn.on("SyncIncludeHost", handleSyncIncludeHost);

            return () => {
                conn.off("SyncDefaultVote", handleSyncDefaultVote);
                conn.off("SyncIncludeHost", handleSyncIncludeHost);
            };
        },
        onConnected: (conn: HubConnection) => {
            void getVotes(conn);
            void getDefaultVote(conn);
            void getIncludeHost(conn);
        },
        onReconnected: (conn: HubConnection) => {
            void getVotes(conn);
            void getDefaultVote(conn);
            void getComments(conn);
        },
    });

    return {
        ...voteConnection,
        defaultVoteOption,
        setDefaultVoteOption,
        includeHostOption,
        setIncludeHostOption,
    };
};

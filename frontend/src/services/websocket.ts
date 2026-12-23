import { HubConnectionBuilder, HubConnectionState, LogLevel, type HubConnection } from "@microsoft/signalr"
import type { CommentRequestDto, VoteRequestDto } from "../types/types"
import { getAccessToken } from "../api/auth";

export const createVoteConnection = (): HubConnection => {
  return new HubConnectionBuilder()
    .withUrl("/hubs/vote", {
      accessTokenFactory: () => getAccessToken(),
    })
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Debug)
    .build();
}

const sendHubMethod = async (
  connection: HubConnection | null,
  methodName: string,
  ...args: unknown[]
) => {
  if (connection?.state !== HubConnectionState.Connected) {
    throw new Error("Not connected. Please try again.");
  }
  await connection.invoke(methodName, ...args);
};

export const castVote = async (
  connection: HubConnection | null,
  req: VoteRequestDto
) => {
  console.log(`Vote casted: ${req.vote}`);
  await sendHubMethod(connection, "CastVote", req);
};

export const getVotes = async (
  connection: HubConnection | null,
) => {
  console.log("Getting votes...");
  await sendHubMethod(connection, "GetVotes");
};

export const getSessionState = async (
  connection: HubConnection | null,
) => {
  await sendHubMethod(connection, "GetSessionState");
};

export const getComments = async (
  connection: HubConnection | null,
) => {
  await sendHubMethod(connection, "GetComments");
};

export const toggleSessionState = async (
  connection: HubConnection | null,
) => {
  await sendHubMethod(connection, "ToggleSessionState");
};

export const setDefaultVote = async (
  connection: HubConnection | null,
  defaultVote: VoteRequestDto["vote"] | null,
) => {
  await sendHubMethod(connection, "SetDefaultVote", defaultVote);
};

export const setIncludeHost = async (
  connection: HubConnection | null,
  include: boolean,
) => {
  await sendHubMethod(connection, "SetIncludeHost", include);
};

export const publishComment = async (
  connection: HubConnection | null,
  comment: CommentRequestDto,
) => {
  await sendHubMethod(connection, "PublishComment", comment);
};

export const deleteComment = async (
  connection: HubConnection | null,
) => {
  await sendHubMethod(connection, "DeleteComment");
};

export const getDefaultVote = async (
  connection: HubConnection | null,
) => {
  await sendHubMethod(connection, "GetDefaultVote");
};

export const getMyVote = async (
  connection: HubConnection | null,
) => {
  await sendHubMethod(connection, "GetMyVote");
};

export const getIncludeHost = async (
  connection: HubConnection | null,
) => {
  await sendHubMethod(connection, "GetIncludeHost");
};
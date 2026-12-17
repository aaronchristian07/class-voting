import { HubConnectionBuilder, HubConnectionState, LogLevel, type HubConnection } from "@microsoft/signalr"
import type { VoteRequestDto } from "../types/types"

export const createVoteConnection = (): HubConnection => {
  return new HubConnectionBuilder()
    .withUrl("/hubs/vote")
    .withAutomaticReconnect()
    .configureLogging(LogLevel.Debug)
    .build();
}

export const castVote = async (
  connection: HubConnection | null,
  req: VoteRequestDto
) => {
  if (connection && connection.state === HubConnectionState.Connected) {
    console.log(`Vote casted: ${req.vote}`);
    connection.send(
      "CastVote",
      req
    )
  }
  else {
    console.error(`[CastVote] State is ${connection?.state.toString() ?? "NotInitialized"}: Cannot send request`)
  }
}

export const getVotes = async (
  connection: HubConnection | null,
) => {
  if (connection && connection.state === HubConnectionState.Connected) {
    console.log("Getting votes...");
    await connection.send(
      "GetVotes"
    )
  }
  else {
    console.error(`[GetVotes] State is ${connection?.state.toString() ?? "NotInitialized"}: Cannot send request`)
  }
}
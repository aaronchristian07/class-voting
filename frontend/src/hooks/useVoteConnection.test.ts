import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HubConnectionState, type HubConnection } from "@microsoft/signalr";
import { useVoteConnection } from "./useVoteConnection";
import * as websocket from "../services/websocket";

type Handler = (...args: unknown[]) => void;

function createMockConnection() {
  const handlers = new Map<string, Set<Handler>>();
  const invoke = vi.fn().mockResolvedValue(undefined);

  const conn = {
    state: HubConnectionState.Connected,
    on: vi.fn((event: string, cb: Handler) => {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)!.add(cb);
    }),
    off: vi.fn((event: string, cb: Handler) => {
      handlers.get(event)?.delete(cb);
    }),
    onreconnecting: vi.fn(),
    onreconnected: vi.fn(),
    onclose: vi.fn(),
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn().mockResolvedValue(undefined),
    invoke,
  } as unknown as HubConnection;

  const emit = (event: string, ...args: unknown[]) => {
    handlers.get(event)?.forEach((cb) => cb(...args));
  };

  return { conn, emit, invoke };
}

describe("useVoteConnection", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("connects, requests initial state, and updates state on hub events", async () => {
    const { conn, emit, invoke } = createMockConnection();
    vi.spyOn(websocket, "createVoteConnection").mockReturnValue(conn);

    const { result, unmount } = renderHook(() => useVoteConnection());

    await waitFor(() => expect(result.current.isConnected).toBe(true));
    expect(invoke).toHaveBeenCalledWith("GetSessionState");
    expect(invoke).toHaveBeenCalledWith("GetComments");

    act(() => {
      emit("SyncSessionState", "Ongoing");
      emit("SyncVotes", [3, 1]);
      emit("SyncMyVote", "Yes");
      emit("SyncComments", {
        voterId: "v1",
        text: "Nice",
        createdAt: "2026-01-01T00:00:00Z",
      });
    });

    expect(result.current.sessionState).toBe("Ongoing");
    expect(result.current.votes).toEqual([3, 1]);
    expect(result.current.myVote).toBe("Yes");
    expect(result.current.comments["v1"]?.text).toBe("Nice");

    act(() => {
      emit("SyncDeleteComment", "v1");
    });
    expect(result.current.comments["v1"]).toBeUndefined();

    unmount();
    expect(conn.stop).toHaveBeenCalled();
  });
});

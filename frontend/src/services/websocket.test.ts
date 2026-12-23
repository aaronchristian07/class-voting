import { describe, expect, it, vi } from "vitest";
import { HubConnectionState, type HubConnection } from "@microsoft/signalr";
import {
  castVote,
  createVoteConnection,
  deleteComment,
  getDefaultVote,
  getIncludeHost,
  getMyVote,
  publishComment,
  setDefaultVote,
  setIncludeHost,
  toggleSessionState,
} from "./websocket";
import * as auth from "../api/auth";

const { withUrlMock, buildMock } = vi.hoisted(() => ({
  withUrlMock: vi.fn(),
  buildMock: vi.fn(() => ({} as HubConnection)),
}));

vi.mock("@microsoft/signalr", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@microsoft/signalr")>();
  return {
    ...actual,
    HubConnectionBuilder: class {
      withUrl(url: string, options?: unknown) {
        withUrlMock(url, options);
        return this;
      }
      withAutomaticReconnect() {
        return this;
      }
      configureLogging() {
        return this;
      }
      build() {
        return buildMock();
      }
    },
  };
});

describe("websocket service", () => {
  it("createVoteConnection configures /hubs/vote with accessTokenFactory", () => {
    vi.spyOn(auth, "getAccessToken").mockReturnValue("token-abc");
    createVoteConnection();

    expect(withUrlMock).toHaveBeenCalledWith(
      "/hubs/vote",
      expect.objectContaining({
        accessTokenFactory: expect.any(Function),
      }),
    );

    const options = withUrlMock.mock.calls[0][1] as { accessTokenFactory: () => string };
    expect(options.accessTokenFactory()).toBe("token-abc");
  });

  it("throws when connection is not connected", async () => {
    const disconnected = { state: HubConnectionState.Disconnected } as HubConnection;
    await expect(toggleSessionState(disconnected)).rejects.toThrow("Not connected");
    await expect(toggleSessionState(null)).rejects.toThrow("Not connected");
  });

  it("invokes expected hub methods when connected", async () => {
    const invoke = vi.fn().mockResolvedValue(undefined);
    const conn = {
      state: HubConnectionState.Connected,
      invoke,
    } as unknown as HubConnection;

    await toggleSessionState(conn);
    await setDefaultVote(conn, "Yes");
    await setIncludeHost(conn, true);
    await getDefaultVote(conn);
    await getIncludeHost(conn);
    await getMyVote(conn);
    await castVote(conn, { vote: "Yes" });
    await publishComment(conn, { text: "hello" });
    await deleteComment(conn);

    expect(invoke.mock.calls).toEqual([
      ["ToggleSessionState"],
      ["SetDefaultVote", "Yes"],
      ["SetIncludeHost", true],
      ["GetDefaultVote"],
      ["GetIncludeHost"],
      ["GetMyVote"],
      ["CastVote", { vote: "Yes" }],
      ["PublishComment", { text: "hello" }],
      ["DeleteComment"],
    ]);
  });
});

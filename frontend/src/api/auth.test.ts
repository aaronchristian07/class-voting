import { beforeEach, describe, expect, it, vi } from "vitest";
import axios from "axios";
import { getAccessToken, loginApi, logoutApi, refreshApi } from "./auth";

vi.mock("axios", () => ({
  default: {
    post: vi.fn(),
  },
}));

const mockedPost = vi.mocked(axios.post);

describe("auth API client", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loginApi stores accessToken and getAccessToken returns it", async () => {
    mockedPost.mockResolvedValueOnce({ data: { accessToken: "jwt-123" } });

    await loginApi("secret");

    expect(mockedPost).toHaveBeenCalledWith("/api/auth/login", { password: "secret" });
    expect(getAccessToken()).toBe("jwt-123");
  });

  it("loginApi maps 401 and 429 errors", async () => {
    mockedPost.mockRejectedValueOnce({ response: { status: 401 } });
    await expect(loginApi("bad")).rejects.toThrow("Incorrect password");

    mockedPost.mockRejectedValueOnce({ response: { status: 429 } });
    await expect(loginApi("bad")).rejects.toThrow("Too many requests");
  });

  it("refreshApi updates accessToken with credentials", async () => {
    mockedPost.mockResolvedValueOnce({ data: { accessToken: "jwt-456" } });

    await refreshApi();

    expect(mockedPost).toHaveBeenCalledWith("/api/auth/refresh", null, {
      withCredentials: true,
    });
    expect(getAccessToken()).toBe("jwt-456");
  });

  it("logoutApi clears stored accessToken", async () => {
    mockedPost.mockResolvedValueOnce({ data: { accessToken: "jwt-789" } });
    await loginApi("secret");
    expect(getAccessToken()).toBe("jwt-789");

    mockedPost.mockResolvedValueOnce({});
    await logoutApi();

    expect(mockedPost).toHaveBeenCalledWith("/api/auth/logout", null, {
      withCredentials: true,
    });
    expect(getAccessToken()).toBe("");
  });
});

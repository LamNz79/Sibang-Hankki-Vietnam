import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch, isSignedOut } from "./client";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("isSignedOut", () => {
  it("is true only for 401 and 403 responses", () => {
    const signedOut = [401, 403, 404, 500].map((status) => isSignedOut(new ApiError(status, "error")));
    expect(signedOut).toEqual([true, true, false, false]);
    expect(isSignedOut(new Error("network"))).toBe(false);
  });
});

describe("apiFetch", () => {
  it("keeps the timeout when the caller provides a signal", async () => {
    const timeoutController = new AbortController();
    vi.spyOn(AbortSignal, "timeout").mockReturnValue(timeoutController.signal);
    const fetchMock = vi.fn().mockReturnValue(new Promise(() => undefined));
    vi.stubGlobal("fetch", fetchMock);

    void apiFetch("/api/test", { signal: new AbortController().signal });
    const signal = fetchMock.mock.calls[0][1].signal as AbortSignal;

    expect(signal.aborted).toBe(false);
    timeoutController.abort();
    expect(signal.aborted).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { ApiError, isSignedOut } from "./client";

describe("isSignedOut", () => {
  it("is true only for 401 and 403 responses", () => {
    const signedOut = [401, 403, 404, 500].map((status) => isSignedOut(new ApiError(status, "error")));
    expect(signedOut).toEqual([true, true, false, false]);
    expect(isSignedOut(new Error("network"))).toBe(false);
  });
});

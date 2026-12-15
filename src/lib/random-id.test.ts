import { afterEach, describe, expect, it, vi } from "vitest";
import { createRandomId } from "@/lib/random-id";

describe("createRandomId", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("uses secure random bytes when randomUUID is unavailable", () => {
    vi.stubGlobal("crypto", {
      getRandomValues: (bytes: Uint8Array) => bytes.fill(15),
    });

    expect(createRandomId()).toBe("0f".repeat(16));
  });
});

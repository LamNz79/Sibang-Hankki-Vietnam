import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const post = (headers: Record<string, string>) =>
  POST(
    new Request("http://shop.test/api/reservations", {
      method: "POST",
      headers: { host: "shop.test", cookie: "SESSION=abc", ...headers },
      body: '{"restaurantSlug":"x"}',
    }),
  );

describe("POST /api/reservations", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("rejects cross-site origins without calling the backend", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await post({ origin: "https://evil.example", "content-type": "application/json" });
    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects cross-site requests without an Origin header", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const res = await post({ "sec-fetch-site": "cross-site", "content-type": "application/json" });
    expect(res.status).toBe(403);
  });

  it("rejects non-JSON bodies (no-cors text/plain trick)", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = await post({ origin: "http://shop.test", "content-type": "text/plain" });
    expect(res.status).toBe(415);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("forwards same-origin JSON requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await post({ origin: "http://shop.test", "content-type": "application/json" });
    expect(res.status).toBe(201);
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

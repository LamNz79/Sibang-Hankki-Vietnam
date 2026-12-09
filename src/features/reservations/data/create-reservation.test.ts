import { afterEach, describe, expect, it, vi } from "vitest";
import { createReservation, PreOrderRequestError } from "./create-reservation";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("create reservation API", () => {
  it("sends the backend contract and idempotency key", async () => {
    vi.stubEnv("API_BASE_URL", "");
    const response = {
      id: "reservation-id",
      reference: "SHK-123",
      restaurantSlug: "anan-saigon",
      date: "2026-10-05",
      time: "18:30",
      partySize: 2,
      status: "CONFIRMED" as const,
      requiresRestaurantConfirmation: false,
      managementToken: "management-token",
      createdAt: "2026-10-02T00:00:00Z",
    };
    const fetchMock = vi.fn().mockResolvedValue(Response.json(response));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      createReservation({
        idempotencyKey: "request-1",
        restaurantSlug: "anan-saigon",
        date: "2026-10-05",
        time: "18:30",
        partySize: 2,
        customerName: "Minh Lam",
        customerPhone: "0900000000",
        specialRequest: "Window seat",
        preOrderNote: "Sharing set for two",
        preOrderItems: [{ menuId: "menu-1", quantity: 2 }],
      }),
    ).resolves.toEqual(response);

    expect(fetchMock).toHaveBeenCalledWith("/api/reservations", {
      method: "POST",
      signal: expect.any(AbortSignal),
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "Idempotency-Key": "request-1",
      },
      body: JSON.stringify({
        restaurantSlug: "anan-saigon",
        date: "2026-10-05",
        time: "18:30",
        partySize: 2,
        customerName: "Minh Lam",
        customerPhone: "0900000000",
        specialRequest: "Window seat",
        preOrderNote: "Sharing set for two",
        preOrderItems: [{ menuId: "menu-1", quantity: 2 }],
      }),
    });
  });

  it("explains a capacity conflict", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(null, { status: 409 })),
    );

    await expect(
      createReservation({
        idempotencyKey: "request-1",
        restaurantSlug: "anan-saigon",
        date: "2026-10-05",
        time: "18:30",
        partySize: 2,
        customerName: "Minh Lam",
        customerPhone: "0900000000",
      }),
    ).rejects.toThrow("no longer available");
  });

  it("maps a backend pre-order code instead of the capacity message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json(
        { status: 409, code: "PRE_ORDER_MENU_ITEM_UNAVAILABLE" },
        { status: 409 },
      )),
    );

    await expect(
      createReservation({
        idempotencyKey: "request-1",
        restaurantSlug: "anan-saigon",
        date: "2026-10-05",
        time: "18:30",
        partySize: 2,
        customerName: "Minh Lam",
        customerPhone: "0900000000",
        preOrderItems: [{ menuId: "menu-1", quantity: 2 }],
      }),
    ).rejects.toEqual(new PreOrderRequestError("menuChanged"));
  });
});

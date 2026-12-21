import { afterEach, describe, expect, it, vi } from "vitest";
import { changePassword, login, logout, registerCustomer } from "./session";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("customer registration", () => {
  it("fetches CSRF before posting the customer payload", async () => {
    vi.stubEnv("API_BASE_URL", "");
    const registration = {
      userid: "customer01",
      email: "customer@example.com",
      name: "Customer Name",
      phone: "0901234567",
      password: " Customer@2026 ",
    };
    const customer = {
      id: "customer-id",
      userid: registration.userid,
      email: registration.email,
      name: registration.name,
      role: "CUSTOMER" as const,
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({
        headerName: "X-CSRF-TOKEN",
        parameterName: "_csrf",
        token: "csrf-token",
      }))
      .mockResolvedValueOnce(Response.json(customer, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(registerCustomer(registration)).resolves.toEqual(customer);
    expect(fetchMock.mock.calls[1]).toEqual([
      "/api/auth/register",
      {
        method: "POST",
        signal: expect.any(AbortSignal),
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": "csrf-token",
        },
        body: JSON.stringify(registration),
      },
    ]);
  });
});

describe("session login", () => {
  it("fetches a CSRF token before submitting credentials", async () => {
    vi.stubEnv("API_BASE_URL", "");
    const user = {
      id: "user-id",
      userid: "owner",
      role: "OWNER" as const,
      restaurantId: "restaurant-id",
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({
        headerName: "X-CSRF-TOKEN",
        parameterName: "_csrf",
        token: "csrf-token",
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json(user));
    vi.stubGlobal("fetch", fetchMock);

    await expect(login("owner", "secret-password")).resolves.toEqual(user);
    expect(fetchMock.mock.calls[1]).toEqual([
      "/api/auth/login",
      {
        method: "POST",
        signal: expect.any(AbortSignal),
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
          "X-CSRF-TOKEN": "csrf-token",
        },
        body: new URLSearchParams({
          userid: "owner",
          password: "secret-password",
        }),
      },
    ]);
  });
});

describe("session logout", () => {
  it("gets CSRF before ending the session", async () => {
    vi.stubEnv("API_BASE_URL", "");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({
        headerName: "X-CSRF-TOKEN",
        parameterName: "_csrf",
        token: "csrf-token",
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await logout();
    expect(fetchMock.mock.calls[1]).toEqual([
      "/api/auth/logout",
      {
        method: "POST",
        signal: expect.any(AbortSignal),
        headers: {
          Accept: "application/json",
          "X-CSRF-TOKEN": "csrf-token",
        },
      },
    ]);
  });
});

describe("password change", () => {
  it("sends both passwords with CSRF protection", async () => {
    vi.stubEnv("API_BASE_URL", "");
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({
        headerName: "X-CSRF-TOKEN",
        parameterName: "_csrf",
        token: "csrf-token",
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await changePassword("OldPassword@2026!", "NewPassword@2026!");
    expect(fetchMock.mock.calls[1]).toEqual([
      "/api/auth/password",
      {
        method: "PATCH",
        signal: expect.any(AbortSignal),
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "X-CSRF-TOKEN": "csrf-token",
        },
        body: JSON.stringify({
          currentPassword: "OldPassword@2026!",
          newPassword: "NewPassword@2026!",
        }),
      },
    ]);
  });
});

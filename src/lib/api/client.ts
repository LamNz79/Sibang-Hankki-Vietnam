// src/lib/api/client.ts
import { apiEndpoints } from "./endpoints";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Server: gọi thẳng backend. Client: dùng same-origin (qua rewrites, xem mục 4).
const getBaseUrl = () =>
  typeof window === "undefined"
    ? (process.env.API_BASE_URL ?? "http://localhost:8080")
    : "";

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const timeoutSignal = AbortSignal.timeout(10_000);
  const res = await fetch(`${getBaseUrl()}${path}`, {
    ...init,
    // A hung backend must not hold a server render (or a click) forever.
    signal: init?.signal ? AbortSignal.any([init.signal, timeoutSignal]) : timeoutSignal,
    headers: {
      Accept: "application/json",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    throw new ApiError(
      res.status,
      `${res.status} ${res.statusText}`,
      await res.json().catch(() => undefined),
    );
  }

  return (res.status === 204 ? undefined : await res.json()) as T;
}
export type CsrfToken = {
  headerName: string;
  parameterName: string;
  token: string;
};

export function getCsrfToken() {
  return apiFetch<CsrfToken>(apiEndpoints.authCsrf, { cache: "no-store" });
}

/** A write the backend guards with CSRF: fetches a fresh token, then sends `body` (if any) as JSON. */
export async function apiSend<T>(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<T> {
  const csrf = await getCsrfToken();
  return apiFetch<T>(path, {
    method,
    headers: { ...headers, [csrf.headerName]: csrf.token },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

/** The request needs an account and there is no session (or not one with access). */
export const isSignedOut = (error: unknown) =>
  error instanceof ApiError && (error.status === 401 || error.status === 403);

/** The backend's error `code` (e.g. "COUPON_EXPIRED") when it starts with `prefix`; null for network errors, 5xx and other codes. */
export function apiErrorCode<C extends string = string>(error: unknown, prefix = ""): C | null {
  if (!(error instanceof ApiError)) return null;
  const body = error.body;
  const code = typeof body === "object" && body !== null && "code" in body ? body.code : null;
  return typeof code === "string" && code.startsWith(prefix) ? (code as C) : null;
}

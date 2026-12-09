import { getCsrfToken } from "@/features/auth/data/session";
import { apiFetch } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

/** Per-restaurant service configuration (Feature Concepts V4 p.14). */
export type RestaurantServiceSettings = {
  preOrderMode: "DISABLED" | "PAY_AT_RESTAURANT";
  preOrderMinSubtotal: number | null;
  /** Admin-only switch; on only for an ACTIVE restaurant with business hours (server gate). */
  waitlistEnabled: boolean;
  /** 1-4 uppercase letters, e.g. "A" -> A-018 */
  waitlistQueuePrefix: string;
  /** 1-10; one more call is rejected and staff mark the ticket no-show */
  waitlistMaxCalls: number;
  /** Admin-only: the restaurant accepts Sibang-funded coupons (contract clause; Sibang reimburses the discount). */
  platformCouponsEnabled: boolean;
};

export type OwnerServiceSettingsUpdate = Pick<
  RestaurantServiceSettings,
  "preOrderMinSubtotal" | "waitlistQueuePrefix" | "waitlistMaxCalls"
>;

async function put<T>(path: string, body: unknown) {
  const csrf = await getCsrfToken();
  return apiFetch<T>(path, {
    method: "PUT",
    headers: { [csrf.headerName]: csrf.token },
    body: JSON.stringify(body),
  });
}

export function getSystemAdminServiceSettings(id: string, signal?: AbortSignal) {
  return apiFetch<RestaurantServiceSettings>(
    apiEndpoints.systemAdminRestaurantServiceSettings(id),
    { cache: "no-store", signal },
  );
}

/** Rejected by the server (activation gate) when the restaurant has no available menu. */
export function updateSystemAdminServiceSettings(id: string, settings: RestaurantServiceSettings) {
  return put<RestaurantServiceSettings>(
    apiEndpoints.systemAdminRestaurantServiceSettings(id),
    settings,
  );
}

export function getOwnerServiceSettings(signal?: AbortSignal) {
  return apiFetch<RestaurantServiceSettings>(apiEndpoints.ownerServiceSettings, {
    cache: "no-store",
    signal,
  });
}

/**
 * Owners change the minimum subtotal and the waitlist prefix / max calls; enabling stays with System Admin.
 * Always send every field: a null preOrderMinSubtotal clears the minimum on the server.
 */
export function updateOwnerServiceSettings(settings: OwnerServiceSettingsUpdate) {
  return put<RestaurantServiceSettings>(apiEndpoints.ownerServiceSettings, settings);
}

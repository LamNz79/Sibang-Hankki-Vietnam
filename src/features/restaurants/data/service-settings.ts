import { getCsrfToken } from "@/features/auth/data/session";
import { apiFetch } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

/** Per-restaurant service configuration (Feature Concepts V4 p.14). */
export type RestaurantServiceSettings = {
  preOrderMode: "DISABLED" | "PAY_AT_RESTAURANT";
  preOrderMinSubtotal: number | null;
};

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

/** Owners may only change the minimum subtotal; enabling stays with System Admin. */
export function updateOwnerServiceSettings(preOrderMinSubtotal: number | null) {
  return put<RestaurantServiceSettings>(apiEndpoints.ownerServiceSettings, {
    preOrderMinSubtotal,
  });
}

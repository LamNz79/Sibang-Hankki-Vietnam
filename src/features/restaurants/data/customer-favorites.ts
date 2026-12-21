import type { RestaurantSummary } from "@/features/restaurants/data/api";
import { apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export function getCustomerFavorites(signal?: AbortSignal) {
  return apiFetch<RestaurantSummary[]>(apiEndpoints.customerFavorites, {
    cache: "no-store",
    signal,
  });
}

export function saveCustomerFavorite(slug: string) {
  return apiSend<void>("PUT", apiEndpoints.customerFavorite(slug));
}

export function removeCustomerFavorite(slug: string) {
  return apiSend<void>("DELETE", apiEndpoints.customerFavorite(slug));
}

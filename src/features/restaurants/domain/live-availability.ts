import type { RestaurantAvailability } from "@/features/reservations/data/availability";
import { getRestaurantDateKey } from "@/lib/date-time";

export type RestaurantAvailabilityMap = Record<
  string,
  RestaurantAvailability | null
>;

export function getRestaurantLocalDate(date = new Date()) {
  return getRestaurantDateKey(date);
}

export type LiveAvailabilityState =
  | { kind: "unknown" }
  | { kind: "contact" }
  | { kind: "unavailable"; partySize: number }
  | { kind: "available"; time: string; confirmationRequired: boolean };

export function getLiveAvailabilityState(
  availability: RestaurantAvailability | null | undefined,
): LiveAvailabilityState {
  if (!availability) return { kind: "unknown" };
  if (availability.slots.length === 0) {
    return availability.requiresRestaurantConfirmation
      ? { kind: "contact" }
      : { kind: "unavailable", partySize: availability.partySize };
  }
  return {
    kind: "available",
    time: availability.slots[0],
    confirmationRequired: availability.requiresRestaurantConfirmation,
  };
}

/** "Recommended" order: restaurants with a bookable slot today first, then by name. */
export function sortByRecommended<T extends { slug: string; name: string }>(
  restaurants: T[],
  availability: Record<string, RestaurantAvailability | null | undefined>,
) {
  const hasSlot = (slug: string) => (getFirstLiveTime(availability[slug]) ? 0 : 1);
  return [...restaurants].sort(
    (a, b) => hasSlot(a.slug) - hasSlot(b.slug) || a.name.localeCompare(b.name),
  );
}

export function getFirstLiveTime(
  availability: RestaurantAvailability | null | undefined,
) {
  return availability?.slots[0] ?? null;
}

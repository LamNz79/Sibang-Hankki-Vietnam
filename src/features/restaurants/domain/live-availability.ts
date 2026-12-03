import dayjs from "dayjs";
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
  | { kind: "next"; date: string; time: string; tomorrow: boolean }
  | { kind: "available"; time: string; confirmationRequired: boolean };

export function getLiveAvailabilityState(
  availability: RestaurantAvailability | null | undefined,
): LiveAvailabilityState {
  if (!availability) return { kind: "unknown" };
  if (availability.slots.length === 0) {
    if (availability.requiresRestaurantConfirmation) return { kind: "contact" };
    const next = availability.nextAvailable;
    return next
      ? {
          kind: "next",
          date: next.date,
          time: next.time,
          tomorrow: next.date === dayjs(availability.date).add(1, "day").format("YYYY-MM-DD"),
        }
      : { kind: "unavailable", partySize: availability.partySize };
  }
  return {
    kind: "available",
    time: availability.slots[0],
    confirmationRequired: availability.requiresRestaurantConfirmation,
  };
}

/**
 * "Recommended" order: a bookable slot today first, then full today but open on a
 * later day, then the rest; by name within each group.
 */
export function sortByRecommended<T extends { slug: string; name: string }>(
  restaurants: T[],
  availability: Record<string, RestaurantAvailability | null | undefined>,
) {
  const rank = (slug: string) => {
    const kind = getLiveAvailabilityState(availability[slug]).kind;
    return kind === "available" ? 0 : kind === "next" ? 1 : 2;
  };
  return [...restaurants].sort(
    (a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name),
  );
}

export function getFirstLiveTime(
  availability: RestaurantAvailability | null | undefined,
) {
  return availability?.slots[0] ?? null;
}

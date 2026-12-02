import { getAvailability } from "@/features/reservations/data/availability";
import type { RestaurantSummary } from "@/features/restaurants/data/types";
import {
  getRestaurantLocalDate,
  type RestaurantAvailabilityMap,
} from "@/features/restaurants/domain/live-availability";

/** Today's availability for 2 guests per restaurant; a failed lookup maps to null. */
export async function getTodayAvailability(
  restaurants: Pick<RestaurantSummary, "slug">[],
  signal?: AbortSignal,
): Promise<RestaurantAvailabilityMap> {
  const today = getRestaurantLocalDate();
  return Object.fromEntries(
    await Promise.all(
      restaurants.map(async (restaurant) => {
        try {
          return [restaurant.slug, await getAvailability(restaurant.slug, today, 2, signal)] as const;
        } catch {
          return [restaurant.slug, null] as const;
        }
      }),
    ),
  );
}

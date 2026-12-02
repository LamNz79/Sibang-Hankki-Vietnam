import { RestaurantListScreen } from "@/features/restaurants";
import { getRestaurants } from "@/features/restaurants/data/api";
import { getTodayAvailability } from "@/features/restaurants/data/today-availability";

function positiveInteger(value: string | string[] | undefined) {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export default async function CustomerRestaurantsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const restaurants = await getRestaurants({
    provinceCode: positiveInteger(query.provinceCode),
    wardCode: positiveInteger(query.wardCode),
  });
  const availability = await getTodayAvailability(restaurants);

  return <RestaurantListScreen restaurants={restaurants} availability={availability} />;
}

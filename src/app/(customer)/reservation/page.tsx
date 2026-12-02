import { ReservationBookingScreen } from "@/features/reservations";
import { getRestaurant } from "@/features/restaurants/data/api";
import { notFound, redirect } from "next/navigation";

type SearchValue = string | string[] | undefined;
const first = (value: SearchValue) => (Array.isArray(value) ? value[0] : value);

export default async function CustomerReservationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, SearchValue>>;
}) {
  const query = await searchParams;
  const slug = first(query.restaurant);
  if (!slug) redirect("/restaurants");
  const restaurant = await getRestaurant(slug);

  if (!restaurant) notFound();

  return (
    <ReservationBookingScreen
      restaurant={restaurant}
      changeReservationId={first(query.change)}
      prefill={{
        date: first(query.date),
        time: first(query.time),
        guests: first(query.guests),
      }}
    />
  );
}

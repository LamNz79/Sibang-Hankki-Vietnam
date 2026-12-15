import { notFound } from "next/navigation";
import { RestaurantNewsScreen } from "@/features/community/components/restaurant-news-screen";
import { getRestaurant } from "@/features/restaurants/data/api";

export default async function RestaurantNewsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = await getRestaurant(slug);
  if (!restaurant) notFound();

  return <RestaurantNewsScreen restaurant={{ slug: restaurant.slug, name: restaurant.name }} />;
}

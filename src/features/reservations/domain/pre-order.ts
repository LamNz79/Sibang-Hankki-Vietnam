import type { RestaurantMenuCategory } from "@/features/restaurants/data/types";

/** Selected dishes in menu order, as sent to the API. The server re-prices them. */
export function buildPreOrderItems(
  categories: RestaurantMenuCategory[],
  quantities: Record<string, number>,
) {
  return categories.flatMap((category) =>
    category.items
      .filter((item) => (quantities[item.id] ?? 0) > 0)
      .map((item) => ({ menuId: item.id, quantity: quantities[item.id] })),
  );
}

/** Display-only subtotal; the server's snapshot is authoritative. */
export function preOrderSubtotal(
  categories: RestaurantMenuCategory[],
  quantities: Record<string, number>,
) {
  return categories
    .flatMap((category) => category.items)
    .reduce((total, item) => total + item.price * (quantities[item.id] ?? 0), 0);
}

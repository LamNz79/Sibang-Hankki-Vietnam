"use client";

import { useLocale, useTranslations } from "next-intl";

/**
 * The API's cuisineLabel is English free text ("Vietnamese contemporary").
 * Keep it in English; elsewhere show the translated cuisine for a known cuisineKey.
 */
export function useCuisineLabel() {
  const locale = useLocale();
  const t = useTranslations("RestaurantDiscovery");
  return (restaurant: { cuisineKey: string; cuisineLabel: string }) =>
    locale !== "en" && t.has(`cuisine.${restaurant.cuisineKey}`)
      ? t(`cuisine.${restaurant.cuisineKey}`)
      : restaurant.cuisineLabel;
}

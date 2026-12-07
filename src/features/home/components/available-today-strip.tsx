"use client";

import Link from "next/link";
import { Group, Stack, Text } from "@mantine/core";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { SectionTitle } from "@/components/ui";
import { RestaurantCard } from "@/features/restaurants/components/restaurant-card";
import { getRestaurants } from "@/features/restaurants/data/api";
import { getTodayAvailability } from "@/features/restaurants/data/today-availability";
import {
  getFirstLiveTime,
  sortByRecommended,
} from "@/features/restaurants/domain/live-availability";
import { uiColors } from "@/theme";

const STRIP_SIZE = 5;

/** Up to five restaurants in the chosen area with a slot left today; a one-line note when none or on error. */
export function AvailableTodayStrip({
  provinceCode,
  wardCode,
  viewAllHref,
}: {
  provinceCode: number;
  wardCode: number | null;
  viewAllHref: string;
}) {
  const t = useTranslations("Home.availableToday");
  const query = useQuery({
    queryKey: ["home-available-today", provinceCode, wardCode],
    queryFn: async ({ signal }) => {
      const restaurants = await getRestaurants(
        { provinceCode, wardCode: wardCode ?? undefined },
        signal,
      );
      const availability = await getTodayAvailability(restaurants, signal);
      const open = sortByRecommended(restaurants, availability)
        .filter((restaurant) => getFirstLiveTime(availability[restaurant.slug]))
        .slice(0, STRIP_SIZE);
      return { open, availability };
    },
    retry: false,
    staleTime: 60_000,
  });

  if (query.isPending) return null;
  const open = query.data?.open ?? [];

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="flex-end">
        <SectionTitle title={t("title")} />
        <Text
          component={Link}
          href={viewAllHref}
          size="sm"
          fw={600}
          c={uiColors.brandPrimary}
          mb={4}
        >
          {t("viewAll")}
        </Text>
      </Group>
      {query.isError || open.length === 0 ? (
        <Text size="sm" c={uiColors.textSecondary}>
          {t(query.isError ? "error" : "empty")}
        </Text>
      ) : open.map((restaurant) => (
        <RestaurantCard
          key={restaurant.slug}
          restaurant={restaurant}
          availability={query.data?.availability[restaurant.slug]}
        />
      ))}
    </Stack>
  );
}

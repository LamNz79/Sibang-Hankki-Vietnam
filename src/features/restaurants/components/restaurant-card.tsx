"use client";

import Link from "next/link";
import { Box, Card, Group, Stack, Text, Title } from "@mantine/core";
import { IconClock, IconMapPin } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import type { RestaurantSummary } from "@/features/restaurants/data/types";
import { getLiveAvailabilityState } from "@/features/restaurants/domain/live-availability";
import { useCuisineLabel } from "@/features/restaurants/hooks/use-cuisine-label";
import type { RestaurantAvailability } from "@/features/reservations/data/availability";
import { uiColors } from "@/theme";

const restaurantLogos: Record<string, string> = {
  "anan-saigon": "/images/restaurant-logos/anan-saigon.jpg",
  refinery: "/images/restaurant-logos/refinery.jpg",
  "mori-teppan": "/images/restaurant-logos/mori-teppan.jpg",
  "hanoi-hearth": "/images/restaurant-logos/hanoi-hearth.jpg",
};

/** Restaurant list card with today's live availability line. */
export function RestaurantCard({
  restaurant,
  availability,
}: {
  restaurant: RestaurantSummary;
  availability: RestaurantAvailability | null | undefined;
}) {
  const t = useTranslations("RestaurantDiscovery");
  const availabilityT = useTranslations("RestaurantAvailability");
  const cuisineLabel = useCuisineLabel();
  const state = getLiveAvailabilityState(availability);
  const availabilityLabel = state.kind === "available"
    ? availabilityT(state.confirmationRequired ? "availableConfirmation" : "available", { time: state.time })
    : state.kind === "unavailable"
      ? availabilityT("unavailable", { count: state.partySize })
      : availabilityT(state.kind);
  // No slot today is a normal state, not an error: keep it neutral.
  const availabilityColor = state.kind === "available" ? uiColors.brandPrimary : uiColors.textSecondary;
  const logoUrl = restaurantLogos[restaurant.slug];
  const cardImageUrl = logoUrl ?? restaurant.imageUrl;

  return (
    <Link href={`/restaurants/${restaurant.slug}`} style={{ textDecoration: "none" }}>
      <Card radius="lg" p={0} style={{ border: `1px solid ${uiColors.border}`, background: uiColors.surface, boxShadow: "none", overflow: "hidden" }}>
        <Group gap={0} wrap="nowrap" align="stretch">
          <Box
            w={96}
            miw={96}
            role="img"
            aria-label={t("imageAlt", { name: restaurant.name })}
            style={{
              backgroundColor: restaurant.heroAccent,
              backgroundImage: cardImageUrl ? `url("${cardImageUrl}")` : undefined,
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              backgroundSize: logoUrl ? "contain" : "cover",
              display: "grid",
              placeItems: "center",
              color: uiColors.textSecondary,
              fontSize: 28,
              fontWeight: 800,
            }}
          >
            {cardImageUrl ? null : restaurant.name.charAt(0)}
          </Box>
          <Stack gap={6} p="md" style={{ flex: 1 }}>
            <Title order={3} size="h4" fw={700} c={uiColors.textPrimary}>{restaurant.name}</Title>
            <Text size="sm" c={uiColors.textSecondary}>{cuisineLabel(restaurant)}</Text>
            <Group gap={6}>
              <IconMapPin size={14} color={uiColors.textSecondary} />
              <Text size="sm" c={uiColors.textSecondary}>{restaurant.area}</Text>
            </Group>
            <Group gap={6} align="flex-start" wrap="nowrap">
              <IconClock size={14} color={availabilityColor} style={{ marginTop: 2, flexShrink: 0 }} />
              <Text size="sm" fw={state.kind === "available" ? 700 : 500} c={availabilityColor}>{availabilityLabel}</Text>
            </Group>
          </Stack>
        </Group>
      </Card>
    </Link>
  );
}

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ActionIcon, Badge, Box, Button, Card, Group, Image, Modal, SimpleGrid, Stack, Text, Title, Tooltip } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconCash, IconClock, IconExternalLink, IconHeart, IconMapPin, IconPhone, IconPhoto, IconToolsKitchen2 } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { MobileShell } from "@/components/layout/customer";
import { RestaurantNewsSection } from "@/features/community/components/restaurant-news-section";
import { useRestaurantPosts } from "@/features/community/hooks/use-community";
import { RestaurantCouponsSection } from "@/features/coupons/components/restaurant-coupons-section";
import { useRestaurantCoupons } from "@/features/coupons/hooks/use-coupons";
import { RestaurantMenuSection } from "@/features/restaurants/components/restaurant-menu-section";
import type { RestaurantRecord } from "@/features/restaurants/data/types";
import { googleMapsDirectionsUrl } from "@/features/restaurants/domain/google-maps";
import { getLiveAvailabilityState } from "@/features/restaurants/domain/live-availability";
import { useAvailabilityLabel } from "@/features/restaurants/hooks/use-availability-label";
import { useCuisineLabel } from "@/features/restaurants/hooks/use-cuisine-label";
import { useSaveRestaurantAction } from "@/features/restaurants/hooks/use-save-restaurant-action";
import type { RestaurantAvailability } from "@/features/reservations/data/availability";
import { uiColors } from "@/theme";

export function RestaurantDetailsScreen({
  restaurant,
  availability,
}: {
  restaurant: RestaurantRecord;
  availability: RestaurantAvailability | null;
}) {
  const t = useTranslations("RestaurantDetails");
  const discoveryT = useTranslations("RestaurantDiscovery");
  const cuisineLabel = useCuisineLabel();
  // Tags are free text from the API ("Special deal"); translate the ones that match a known benefit.
  const tagLabel = (tag: string) => {
    const key = `benefits.${tag.trim().toLowerCase().replace(/\s+/g, "_")}`;
    return discoveryT.has(key) ? discoveryT(key) : tag;
  };
  const [galleryOpened, gallery] = useDisclosure(false);
  const { isSaved, loading: saving, disabled: saveDisabled, onToggle } = useSaveRestaurantAction(restaurant.slug);
  // News posts link to #coupons and #menu; both sections above the menu load late and push it down, so scroll once they settle.
  const couponsPending = useRestaurantCoupons(restaurant.slug).isPending;
  const postsPending = useRestaurantPosts(restaurant.slug).isPending;
  useEffect(() => {
    if (couponsPending || postsPending || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [couponsPending, postsPending]);
  const galleryImages = restaurant.galleryImages.length
    ? restaurant.galleryImages
    : restaurant.imageUrl
      ? [{ imageUrl: restaurant.imageUrl, imageAlt: restaurant.imageAlt }]
      : [];
  const menuCategories = restaurant.menuCategories ?? [];
  const availabilityState = getLiveAvailabilityState(availability);
  const availabilityLabel = useAvailabilityLabel()(availabilityState);
  // Today's open slots, or the single next open slot on a later day, as one-tap booking links.
  const slotLinks = !availability
    ? []
    : availabilityState.kind === "next"
      ? [{ date: availabilityState.date, time: availabilityState.time }]
      : availability.slots.slice(0, 4).map((time) => ({ date: availability.date, time }));

  return (
    <MobileShell
      title={t("title")}
      subtitle={t("subtitle")}
      backHref="/restaurants"
      bottomNav={null}
      headerAction={
        <Tooltip label={t(isSaved ? "unsave" : "save")}>
          <ActionIcon
            variant={isSaved ? "filled" : "light"}
            color="warmCoral"
            radius="xl"
            size={40}
            loading={saving}
            disabled={saveDisabled}
            aria-label={t(isSaved ? "unsave" : "save")}
            onClick={onToggle}
          >
            <IconHeart size={20} fill={isSaved ? "currentColor" : "none"} />
          </ActionIcon>
        </Tooltip>
      }
      footerContent={
        <Link href={`/reservation?restaurant=${restaurant.slug}`} style={{ textDecoration: "none" }}>
          <Button fullWidth radius="md" size="lg" color="warmCoral">
            {t("selectDateTime")}
          </Button>
        </Link>
      }
    >
      <Box
        h={280}
        role="group"
        aria-label={restaurant.imageAlt ?? restaurant.name}
        style={{
          position: "relative",
          borderRadius: 24,
          backgroundColor: restaurant.heroAccent,
          backgroundImage: restaurant.imageUrl
            ? `url("${restaurant.imageUrl}")`
            : undefined,
          backgroundPosition: "center",
          backgroundSize: "cover",
        }}
      >
        {galleryImages.length > 0 ? (
          <Button
            variant="white"
            color="dark"
            leftSection={<IconPhoto size={16} />}
            onClick={gallery.open}
            style={{ position: "absolute", right: 16, bottom: 16 }}
          >
            {t("viewPhotos", { count: galleryImages.length })}
          </Button>
        ) : null}
      </Box>

      <Modal
        opened={galleryOpened}
        onClose={gallery.close}
        title={<Text fw={800}>{t("photosTitle", { name: restaurant.name })}</Text>}
        size="xl"
        centered
      >
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          {galleryImages.map((image, index) => (
            <Image
              key={`${image.imageUrl}-${index}`}
              src={image.imageUrl}
              alt={image.imageAlt ?? restaurant.name}
              h={260}
              radius="md"
              fit="cover"
            />
          ))}
        </SimpleGrid>
      </Modal>

      <Stack gap="sm">
        <Group gap="xs">
          <Badge variant="light" color="warmCoral" radius="xl" tt="none">
            {cuisineLabel(restaurant)}
          </Badge>
          <Group gap={4} wrap="nowrap">
            <IconMapPin size={14} color={uiColors.textSecondary} />
            <Text size="sm" fw={650} c={uiColors.textSecondary}>
              {restaurant.district}
            </Text>
          </Group>
        </Group>
        <Title order={1} size="h1" c={uiColors.textPrimary}>{restaurant.name}</Title>

        <Group gap="xs">
          {restaurant.tags.map((tag) => (
            <Badge
              key={tag}
              variant="outline"
              color="gray"
              radius="xl"
              size="md"
              tt="none"
              styles={{ label: { color: uiColors.textPrimary } }}
            >
              {tagLabel(tag)}
            </Badge>
          ))}
        </Group>
      </Stack>

      {/* Plain fact rows instead of an icon-in-a-tinted-square card per fact. */}
      <Card radius="lg" p={0} style={{ border: `1px solid ${uiColors.border}`, background: uiColors.surface }}>
        <Group gap="sm" wrap="nowrap" px="md" py="sm" style={{ borderBottom: `1px solid ${uiColors.border}` }}>
          <IconClock size={18} color={uiColors.textSecondary} style={{ flexShrink: 0 }} />
          <Text size="sm" c={uiColors.textSecondary} style={{ flex: 1 }}>{t("openHours")}</Text>
          <Text size="sm" fw={700} c={uiColors.textPrimary}>{restaurant.openHours}</Text>
        </Group>
        <Group gap="sm" wrap="nowrap" px="md" py="sm" style={{ borderBottom: `1px solid ${uiColors.border}` }}>
          <IconCash size={18} color={uiColors.textSecondary} style={{ flexShrink: 0 }} />
          <Text size="sm" c={uiColors.textSecondary} style={{ flex: 1 }}>{t("priceRange")}</Text>
          <Text size="sm" fw={700} c={uiColors.textPrimary}>{restaurant.priceRangeLabel}</Text>
        </Group>
        <Box
          component="a"
          href={googleMapsDirectionsUrl(restaurant)}
          target="_blank"
          rel="noreferrer"
          aria-label={t("directions", { name: restaurant.name })}
          px="md"
          py="sm"
          style={{ display: "block", color: "inherit", textDecoration: "none" }}
        >
          <Group gap="sm" wrap="nowrap" align="flex-start">
            <IconMapPin size={18} color={uiColors.textSecondary} style={{ flexShrink: 0, marginTop: 2 }} />
            <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
              <Text size="sm" fw={650} c={uiColors.textPrimary}>{restaurant.address}</Text>
              <Group gap={5} wrap="nowrap">
                <IconExternalLink size={16} color={uiColors.brandPrimary} />
                <Text size="xs" fw={700} c={uiColors.brandPrimary} style={{ whiteSpace: "nowrap" }}>
                  {t("openInGoogleMaps")}
                </Text>
              </Group>
            </Stack>
          </Group>
        </Box>
        {restaurant.phone ? (
          <Group gap="sm" wrap="nowrap" px="md" py="sm" style={{ borderTop: `1px solid ${uiColors.border}` }}>
            <IconPhone size={18} color={uiColors.textSecondary} style={{ flexShrink: 0 }} />
            <Text size="sm" fw={650} c={uiColors.textPrimary} style={{ flex: 1, minWidth: 0 }}>{restaurant.phone}</Text>
            <Button component="a" href={`tel:${restaurant.phone.replace(/[^\d+]/g, "")}`} variant="light" color="warmCoral" radius="md" size="xs">
              {t("call")}
            </Button>
          </Group>
        ) : null}
      </Card>

      <Card radius="lg" p="lg" style={{ border: `1px solid ${uiColors.border}`, background: uiColors.brandPrimarySoft }}>
          <Stack gap="xs">
            <Text fw={700} c={uiColors.brandPrimary}>{availabilityLabel}</Text>
            {availability && slotLinks.length > 0 ? (
              <Group gap="xs">
                {slotLinks.map(({ date, time }) => (
                  <Button
                    key={`${date}-${time}`}
                    component={Link}
                    href={`/reservation?${new URLSearchParams({
                      restaurant: restaurant.slug,
                      date,
                      time,
                      guests: String(availability.partySize),
                    }).toString()}`}
                    aria-label={t("bookSlot", { time })}
                    variant="default"
                    radius="md"
                    size="sm"
                  >
                    {time}
                  </Button>
                ))}
              </Group>
            ) : null}
            <Text size="sm" c={uiColors.textSecondary}>{t(availabilityState.kind === "next" ? "availabilityHintNext" : "availabilityHint")}</Text>
          </Stack>
      </Card>

      {restaurant.preOrderEnabled ? (
        <Group gap="xs" wrap="nowrap">
          <IconToolsKitchen2 size={18} color={uiColors.brandPrimary} style={{ flexShrink: 0 }} />
          <Text size="sm" fw={600} c={uiColors.textPrimary}>
            {restaurant.preOrderMinSubtotal
              ? t("preOrderFrom", { amount: restaurant.preOrderMinSubtotal })
              : t("preOrder")}
          </Text>
        </Group>
      ) : null}

      <Card
        radius="lg"
        p="lg"
        style={{
          border: `1px solid ${uiColors.border}`,
          background: uiColors.surface,
        }}
      >
          <Stack gap={6}>
            <Text fw={800} c={uiColors.textPrimary}>{t("about")}</Text>
            <Text
              size="sm"
              c={uiColors.textSecondary}
              style={{ lineHeight: 1.65 }}
            >
              {restaurant.summary}
            </Text>
          </Stack>
      </Card>

      <Stack id="coupons" gap={18}>
        <RestaurantCouponsSection slug={restaurant.slug} />
        <RestaurantNewsSection restaurant={restaurant} />
        <div id="menu">
          <RestaurantMenuSection
            categories={menuCategories}
            restaurantName={restaurant.name}
            restaurantSlug={restaurant.slug}
          />
        </div>
      </Stack>

    </MobileShell>
  );
}

"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Box,
  Button,
  Card,
  Chip,
  Drawer,
  Group,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
} from "@mantine/core";
import {
  IconAdjustmentsHorizontal,
  IconArrowsSort,
  IconMapPinOff,
  IconSearch,
  IconSearchOff,
} from "@tabler/icons-react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { categories } from "@/features/home/data/home-data";
import {
  type BenefitKey,
  type CuisineKey,
} from "@/features/restaurants/data/types";
import type { RestaurantSummary } from "@/features/restaurants/data/api";
import {
  cityLabels,
  matchesCitySlug,
  normalizeCitySlug,
} from "@/features/restaurants/domain/city";
import {
  getFirstLiveTime,
  sortByRecommended,
  type RestaurantAvailabilityMap,
} from "@/features/restaurants/domain/live-availability";
import { RestaurantCard } from "@/features/restaurants/components/restaurant-card";
import { uiColors } from "@/theme";

type SortKey = "recommended" | "earliest";
type PriceKey = "all" | "under150" | "under300" | "over300";

const sortOptions: SortKey[] = ["recommended", "earliest"];
const priceOptions: PriceKey[] = ["all", "under150", "under300", "over300"];
const cuisineOptions: (CuisineKey | "all")[] = ["all", "korean", "chinese", "vietnamese", "japanese", "western"];
const benefitOptions: BenefitKey[] = ["special_deal", "available", "date_night", "michelin"];

const actionChipStyles = { label: { borderRadius: 999, background: uiColors.surface, border: `1px solid ${uiColors.borderStrong}`, minHeight: 40, paddingInline: 14, color: uiColors.textPrimary, fontWeight: 500 }, iconWrapper: { display: "none" } };
function nextOption<T>(list: readonly T[], current: T): T { const i = list.indexOf(current); return list[(i + 1) % list.length]; }
function isOption<T extends string>(options: readonly T[], value: string | null): value is T {
  return value !== null && (options as readonly string[]).includes(value);
}
function filterChipStyles(active: boolean) { return active ? { label: { borderRadius: 10, background: uiColors.brandPrimarySoft, border: `1px solid ${uiColors.brandPrimary}`, minHeight: 42, color: uiColors.brandPrimary, fontWeight: 600 }, iconWrapper: { display: "none" } } : { label: { borderRadius: 10, background: uiColors.surface, border: `1px solid ${uiColors.border}`, minHeight: 42, color: uiColors.textPrimary, fontWeight: 500 }, iconWrapper: { display: "none" } }; }

function RestaurantsContent({ restaurants, availability }: { restaurants: RestaurantSummary[]; availability: RestaurantAvailabilityMap }) {
  const t = useTranslations("RestaurantDiscovery");
  const tNav = useTranslations("Navigation");
  const router = useRouter();
  const searchParams = useSearchParams();
  const categorySlug = searchParams.get("category") ?? undefined;
  const citySlug = searchParams.get("city") ?? undefined;
  const locationScope = searchParams.get("location") ?? undefined;
  const selectedCategory = categories.find((item) => item.slug === categorySlug);
  const selectedCity = citySlug
    ? cityLabels[normalizeCitySlug(citySlug)]
    : undefined;
  const searchScope = selectedCity ?? locationScope ?? t("hoChiMinhCity");
  const pageTitle = selectedCategory
    ? t("categoryTitle", { category: selectedCategory.label, location: searchScope })
    : selectedCity
      ? t("cityTitle", { city: selectedCity })
      : t("title");
  const [sortBy, setSortBy] = useState<SortKey>(() => {
    const requested = searchParams.get("sort");
    return isOption(sortOptions, requested) ? requested : "recommended";
  });
  const [priceFilter, setPriceFilter] = useState<PriceKey>(() => {
    const requested = searchParams.get("price");
    return isOption(priceOptions, requested) ? requested : "all";
  });
  const [cuisineFilter, setCuisineFilter] = useState<CuisineKey | "all">(() => {
    const requested = searchParams.get("cuisine");
    return isOption(cuisineOptions, requested) ? requested : "all";
  });
  const [selectedBenefits, setSelectedBenefits] = useState<BenefitKey[]>([]);
  const [filtersOpened, setFiltersOpened] = useState(false);
  const [query, setQuery] = useState(() => searchParams.get("search") ?? "");

  const filteredRestaurants = (() => {
    const list = restaurants.filter((restaurant) => {
      const haystack = `${restaurant.name} ${restaurant.area} ${restaurant.cuisineLabel}`.toLowerCase();
      const matchesQuery = query.trim().length === 0 || haystack.includes(query.trim().toLowerCase());
      const matchesCity =
        !citySlug || matchesCitySlug(restaurant.citySlug, citySlug);
      const matchesPrice = priceFilter === "all" || restaurant.priceKey === priceFilter;
      const matchesCuisine = cuisineFilter === "all" || restaurant.cuisineKey === cuisineFilter;
      const matchesBenefits = selectedBenefits.length === 0 || selectedBenefits.every((benefit) =>
        benefit === "available"
          ? Boolean(getFirstLiveTime(availability[restaurant.slug]))
          : restaurant.benefits.includes(benefit));
      return matchesQuery && matchesCity && matchesPrice && matchesCuisine && matchesBenefits;
    });

    return sortBy === "earliest"
      ? [...list].sort((a, b) =>
          (getFirstLiveTime(availability[a.slug]) ?? "99:99").localeCompare(
            getFirstLiveTime(availability[b.slug]) ?? "99:99",
          ))
      : sortByRecommended(list, availability);
  })();

  const resetFilters = () => {
    setPriceFilter("all");
    setCuisineFilter("all");
    setSelectedBenefits([]);
  };
  const clearDiscoveryFilters = () => {
    resetFilters();
    setQuery("");
    setSortBy("recommended");

    const locationParams = new URLSearchParams();
    ["location", "provinceCode", "wardCode"].forEach((key) => {
      const value = searchParams.get(key);
      if (value) locationParams.set(key, value);
    });
    const nextQuery = locationParams.toString();
    router.replace(nextQuery ? `/restaurants?${nextQuery}` : "/restaurants");
  };

  return (
    <>
      <MobileShell title={pageTitle} subtitle={t("subtitle")} backHref="/" bottomNav={<BottomNav activePath="/restaurants" />}>
        <TextInput radius="xl" size="md" placeholder={t("searchPlaceholder")} value={query} onChange={(e) => setQuery(e.currentTarget.value)} leftSection={<IconSearch size={16} color={uiColors.textSecondary} />} styles={{ input: { border: `1px solid ${uiColors.border}`, background: uiColors.surface, height: 50, color: uiColors.textPrimary } }} />

        <Text size="sm" c={uiColors.textSecondary}>{t("availabilityContext")}</Text>

        <Group gap="xs" wrap="nowrap" style={{ overflowX: "auto" }} className="hide-scrollbar">
          <Chip radius="xl" size="sm" checked={Boolean(selectedCategory)} readOnly styles={{ label: { borderRadius: 10, background: uiColors.brandPrimarySoft, border: `1px solid ${uiColors.border}`, minHeight: 30, paddingInline: 10, color: uiColors.brandPrimary, fontWeight: 600 }, iconWrapper: { display: "none" } }}>{selectedCategory?.label ?? t("all")}</Chip>
          {[searchScope].map((item) => <Chip key={item} radius="xl" size="sm" checked readOnly styles={{ label: { borderRadius: 10, background: uiColors.surfaceMuted, border: `1px solid ${uiColors.border}`, minHeight: 30, paddingInline: 10, color: uiColors.textPrimary, fontWeight: 600 }, iconWrapper: { display: "none" } }}>{item}</Chip>)}
        </Group>

        <Box style={{ position: "sticky", top: 0, zIndex: 30, marginInline: -16, marginTop: -6, paddingInline: 16, paddingTop: 10, paddingBottom: 12, background: uiColors.surfaceOverlay, backdropFilter: "blur(16px)", borderTop: `1px solid ${uiColors.surface}`, borderBottom: `1px solid ${uiColors.border}`, boxShadow: `0 10px 24px ${uiColors.shadowSoft}` }}>
          <Group gap="sm" wrap="nowrap" style={{ overflowX: "auto" }} className="hide-scrollbar">
            <Chip radius="xl" size="md" checked={sortBy !== "recommended"} onChange={() => setSortBy((current) => nextOption(sortOptions, current))} styles={sortBy !== "recommended" ? { label: { borderRadius: 999, background: uiColors.surface, border: `1px solid ${uiColors.brandPrimary}`, minHeight: 40, paddingInline: 14, color: uiColors.brandPrimary, fontWeight: 600 }, iconWrapper: { display: "none" } } : actionChipStyles} icon={<IconArrowsSort size={14} />}>{t(`sort.${sortBy}`)}</Chip>
            <Chip radius="xl" size="md" checked={filtersOpened || priceFilter !== "all" || cuisineFilter !== "all" || selectedBenefits.length > 0} onChange={() => setFiltersOpened(true)} styles={filtersOpened || priceFilter !== "all" || cuisineFilter !== "all" || selectedBenefits.length > 0 ? { label: { borderRadius: 999, background: uiColors.surface, border: `1px solid ${uiColors.brandPrimary}`, minHeight: 40, paddingInline: 14, color: uiColors.brandPrimary, fontWeight: 600 }, iconWrapper: { display: "none" } } : actionChipStyles} icon={<IconAdjustmentsHorizontal size={14} />}>{t("filters")}</Chip>
            <Chip radius="xl" size="md" checked={priceFilter !== "all"} onChange={() => setPriceFilter((current) => nextOption(priceOptions, current))} styles={priceFilter !== "all" ? { label: { borderRadius: 999, background: uiColors.surface, border: `1px solid ${uiColors.brandPrimary}`, minHeight: 40, paddingInline: 14, color: uiColors.brandPrimary, fontWeight: 600 }, iconWrapper: { display: "none" } } : actionChipStyles}>{t(`price.${priceFilter}`)}</Chip>
            <Chip radius="xl" size="md" checked={cuisineFilter !== "all"} onChange={() => setCuisineFilter((current) => nextOption(cuisineOptions, current))} styles={cuisineFilter !== "all" ? { label: { borderRadius: 999, background: uiColors.surface, border: `1px solid ${uiColors.brandPrimary}`, minHeight: 40, paddingInline: 14, color: uiColors.brandPrimary, fontWeight: 600 }, iconWrapper: { display: "none" } } : actionChipStyles}>{t(`cuisine.${cuisineFilter}`)}</Chip>
          </Group>
        </Box>

        <Group justify="space-between" align="center">
          <Text size="sm" c={uiColors.textSecondary}>{selectedCategory ? t("categoryResults", { category: selectedCategory.label }) : t("restaurants")} <Text span fw={700} c={uiColors.textPrimary}>{filteredRestaurants.length}</Text></Text>
        </Group>

        {filteredRestaurants.length === 0 ? (
          <Card
            radius="lg"
            p="xl"
            style={{
              border: `1px solid ${uiColors.border}`,
              background: uiColors.surfaceAlt,
            }}
          >
            <Stack align="center" gap="sm" ta="center">
              <ThemeIcon
                size={52}
                radius="xl"
                variant="light"
                color="warmCoral"
              >
                {restaurants.length === 0
                  ? <IconMapPinOff size={25} />
                  : <IconSearchOff size={25} />}
              </ThemeIcon>
              <Text fw={800} size="lg">
                {t(restaurants.length === 0
                  ? "empty.locationTitle"
                  : "empty.filtersTitle")}
              </Text>
              <Text size="sm" c={uiColors.textSecondary} maw={360}>
                {restaurants.length === 0
                  ? t("empty.locationDescription", { location: searchScope })
                  : t("empty.filtersDescription")}
              </Text>
              {restaurants.length === 0 ? (
                <Button component={Link} href="/" color="warmCoral" mt="xs">
                  {t("empty.changeLocation")}
                </Button>
              ) : (
                <Button color="warmCoral" mt="xs" onClick={clearDiscoveryFilters}>
                  {t("empty.clearFilters")}
                </Button>
              )}
            </Stack>
          </Card>
        ) : filteredRestaurants.map((restaurant) => (
          <RestaurantCard key={restaurant.slug} restaurant={restaurant} availability={availability[restaurant.slug]} />
        ))}
      </MobileShell>

      <Drawer.Root opened={filtersOpened} onClose={() => setFiltersOpened(false)} position="right" size="78%">
        <Drawer.Overlay />
        <Drawer.Content className="hide-scrollbar" style={{ width: "100%", maxWidth: 560, marginLeft: "auto", marginRight: "auto", right: "50%", transform: "translateX(50%)" }}>
        <Drawer.Header style={{ borderBottom: `1px solid ${uiColors.border}` }}>
          <Drawer.Title><Text fw={800}>{t("filters")}</Text></Drawer.Title>
          <Group gap="xs" wrap="nowrap">
            <Button variant="subtle" color="gray" size="compact-sm" onClick={resetFilters}>{t("reset")}</Button>
            <Drawer.CloseButton aria-label={tNav("close")} />
          </Group>
        </Drawer.Header>
        <Drawer.Body className="hide-scrollbar" style={{ paddingBottom: 0, minHeight: "calc(100vh - 61px)", display: "flex", flexDirection: "column" }}>
        <Stack gap="xl" style={{ flex: 1 }} pt="md">
          <Stack gap="md"><Text fw={700} size="lg">{t("priceRange")}</Text><Group gap="sm">{priceOptions.map((item) => <Chip key={item} checked={priceFilter === item} onChange={() => setPriceFilter(item)} styles={filterChipStyles(priceFilter === item)}>{t(`priceOptions.${item}`)}</Chip>)}</Group></Stack>
          <Box style={{ borderTop: `1px solid ${uiColors.border}`, paddingTop: 24 }}><Stack gap="md"><Text fw={700} size="lg">{t("cuisineTitle")}</Text><Group gap="sm">{cuisineOptions.filter((item) => item !== "all").map((item) => <Chip key={item} checked={cuisineFilter === item} onChange={() => setCuisineFilter(cuisineFilter === item ? "all" : item)} styles={filterChipStyles(cuisineFilter === item)}>{t(`cuisine.${item}`)}</Chip>)}</Group></Stack></Box>
          <Box style={{ borderTop: `1px solid ${uiColors.border}`, paddingTop: 24 }}><Stack gap="md"><Text fw={700} size="lg">{t("benefitsTitle")}</Text><Group gap="sm">{benefitOptions.map((item) => { const active = selectedBenefits.includes(item); return <Chip key={item} checked={active} onChange={() => setSelectedBenefits((current) => active ? current.filter((value) => value !== item) : [...current, item])} styles={filterChipStyles(active)}>{t(`benefits.${item}`)}</Chip>; })}</Group></Stack></Box>
        </Stack>
        <Box style={{ position: "sticky", bottom: 0, marginTop: "auto", paddingTop: 16, paddingBottom: 16, background: uiColors.surfaceOverlay, borderTop: `1px solid ${uiColors.border}` }}>
          <Button radius="md" fullWidth size="lg" color="warmCoral" onClick={() => setFiltersOpened(false)}>{t("showResults", { count: filteredRestaurants.length })}</Button>
        </Box>
        </Drawer.Body>
        </Drawer.Content>
      </Drawer.Root>
    </>
  );
}

export function RestaurantListScreen({ restaurants, availability }: { restaurants: RestaurantSummary[]; availability: RestaurantAvailabilityMap }) {
  const t = useTranslations("RestaurantDiscovery");
  return (
    <Suspense fallback={<MobileShell title={t("title")} subtitle={t("loading")}><Text>{t("loading")}</Text></MobileShell>}>
      <RestaurantsContent restaurants={restaurants} availability={availability} />
    </Suspense>
  );
}

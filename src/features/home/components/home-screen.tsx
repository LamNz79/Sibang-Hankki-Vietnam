"use client";

import {
  Box,
  Button,
  Card,
  Center,
  Group,
  Loader,
  Modal,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import { IconQrcode } from "@tabler/icons-react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useQuery } from "@tanstack/react-query";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { SectionTitle } from "@/components/ui";
import { AvailableTodayStrip } from "@/features/home/components/available-today-strip";
import { HomeHeader } from "@/features/home/components/home-header";
import {
  ChipRow,
  CityTileGrid,
  HeroBanner,
} from "@/features/home/components/home-sections";
import { LocationDrawer } from "@/features/home/components/location-drawer";
import { SpecialCategories } from "@/features/home/components/special-categories";
import {
  categories,
  cityTiles,
} from "@/features/home/data/home-data";
import { getPublicHomeContent } from "@/features/home/data/home-content";
import type { LocationSelection } from "@/features/locations/data/locations";
import { getUpcomingConfirmedReservations } from "@/features/reservations/domain/selectors";
import {
  useCustomerCheckInToken,
  useCustomerReservations,
} from "@/features/reservations/hooks/use-customer-reservations";
import {
  getRestaurantDateTimeKey,
  restaurantTimeZone,
  toRestaurantDate,
} from "@/lib/date-time";
import { uiColors } from "@/theme";

function HomeContent() {
  const t = useTranslations("ReservationQr");
  const homeT = useTranslations("Home");
  const tNav = useTranslations("Navigation");
  const format = useFormatter();
  const formatDate = (date: string, weekday?: "long" | "short") =>
    format.dateTime(toRestaurantDate(date), {
      weekday,
      day: "numeric",
      month: "short",
      timeZone: restaurantTimeZone,
    });
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [location, setLocation] = useState<LocationSelection>({
    label: homeT("location.defaultLocation"),
    provinceCode: 79,
    wardCode: null,
  });
  const [locationOpened, setLocationOpened] = useState(false);
  const [qrPickerOpened, setQrPickerOpened] = useState(false);
  const [pickedQrId, setPickedQrId] = useState<string | null>(null);
  const homeContent = useQuery({
    queryKey: ["home-content", locale],
    queryFn: ({ signal }) => getPublicHomeContent(locale, signal),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const deepLinkedQrId = searchParams.get("qr");
  const selectedQrId = pickedQrId ?? deepLinkedQrId;
  const qrOpened = qrPickerOpened || Boolean(deepLinkedQrId);
  const reservations = useCustomerReservations();
  const confirmedReservations = getUpcomingConfirmedReservations(
    reservations,
    getRestaurantDateTimeKey(),
  );
  const nextConfirmedReservation = confirmedReservations[0];
  const selectedReservation = confirmedReservations.find(
    (reservation) => reservation.id === selectedQrId,
  );
  const checkInToken = useCustomerCheckInToken(selectedReservation);
  const sortOptions = {
    [homeT("sort.recommended")]: "recommended",
    [homeT("sort.earliest")]: "earliest",
  };
  const cuisineOptions = {
    [homeT("cuisines.western")]: "western",
    [homeT("cuisines.chinese")]: "chinese",
    [homeT("cuisines.vietnamese")]: "vietnamese",
    [homeT("cuisines.japanese")]: "japanese",
  };
  const priceOptions = {
    [homeT("prices.under150")]: "under150",
    [homeT("prices.under300")]: "under300",
    [homeT("prices.over300")]: "over300",
  };
  const cityLabel = (slug: string) =>
    homeT.has(`cities.${slug}`) ? homeT(`cities.${slug}`) : undefined;
  const managedCityTiles = homeContent.data
    ? homeContent.data.cityImages.map((city) => ({
        label: cityLabel(city.citySlug)
          ?? city.imageAlt
          ?? city.citySlug.replaceAll("-", " "),
        slug: city.citySlug,
        badge: undefined,
        background: `url('${city.imageUrl}') center / cover`,
      }))
    : cityTiles.map((city) => ({ ...city, label: homeT(`cities.${city.slug}`) }));

  const openQr = () => {
    setPickedQrId(
      confirmedReservations.length === 1 ? nextConfirmedReservation.id : null,
    );
    setQrPickerOpened(true);
  };

  const clearQrDeepLink = () => {
    if (!deepLinkedQrId) return;

    const params = new URLSearchParams(searchParams.toString());
    params.delete("qr");
    const query = params.toString();
    router.replace(query ? `/?${query}` : "/", { scroll: false });
  };

  const closeQr = () => {
    setQrPickerOpened(false);
    setPickedQrId(null);
    clearQrDeepLink();
  };

  const showQrList = () => {
    setPickedQrId(null);
    setQrPickerOpened(true);
    clearQrDeepLink();
  };

  const restaurantParams = (values: Record<string, string>) => {
    const params = new URLSearchParams({
      location: location.label,
      provinceCode: String(location.provinceCode),
      ...values,
    });
    if (location.wardCode !== null) {
      params.set("wardCode", String(location.wardCode));
    }
    return params;
  };

  const openRestaurantList = (key: "sort" | "cuisine" | "price", value: string) => {
    const params = restaurantParams({ [key]: value });
    router.push(`/restaurants?${params.toString()}`);
  };

  return (
    <MobileShell
      title="Sibang Hankki"
      subtitle={homeT("subtitle")}
      withHeaderBorder={false}
      bottomNav={<BottomNav activePath="/" />}
      headerContent={
        <HomeHeader
          location={location.label}
          onOpenLocation={() => setLocationOpened(true)}
          onSearch={(query) => {
            const params = restaurantParams({ search: query });
            router.push(`/restaurants?${params.toString()}`);
          }}
        />
      }
    >
      <LocationDrawer
        opened={locationOpened}
        onClose={() => setLocationOpened(false)}
        selectedLocation={location}
        onSelectLocation={(nextLocation) => {
          setLocation(nextLocation);
          setLocationOpened(false);
        }}
      />

      {nextConfirmedReservation ? (
        <>
          <Card
            radius="lg"
            p="md"
            style={{
              border: `1px solid ${uiColors.border}`,
              background: uiColors.statusSuccessSurface,
            }}
          >
            <Stack gap="sm">
              <Group gap="sm" wrap="nowrap">
                <ThemeIcon color="teal" variant="light" radius="md" size={40}>
                  <IconQrcode size={21} />
                </ThemeIcon>
                <Stack gap={1} style={{ flex: 1 }}>
                  <Text fw={800} size="sm" c={uiColors.statusSuccessText}>
                    {confirmedReservations.length === 1
                      ? t("home.singleConfirmed")
                      : t("home.multipleConfirmed", {
                          count: confirmedReservations.length,
                        })}
                  </Text>
                  <Text size="xs" c={uiColors.textSecondary}>
                    {confirmedReservations.length === 1
                      ? `${nextConfirmedReservation.restaurantName} · ${formatDate(nextConfirmedReservation.date)} · ${nextConfirmedReservation.time}`
                      : t("home.chooseReservation")}
                  </Text>
                </Stack>
              </Group>
              <Button
                color="teal"
                variant="light"
                fullWidth
                leftSection={<IconQrcode size={18} />}
                onClick={openQr}
              >
                {confirmedReservations.length === 1
                  ? t("home.show")
                  : t("home.viewCodes")}
              </Button>
            </Stack>
          </Card>

          <Modal
            opened={qrOpened}
            onClose={closeQr}
            closeButtonProps={{ "aria-label": tNav("close") }}
            title={
              selectedReservation
                ? t("home.modalTitle")
                : t("home.listTitle")
            }
            centered
            radius="lg"
            size="xs"
          >
            {selectedReservation ? (
              <Stack align="center" gap="md">
                {checkInToken.isPending ? (
                  <Center mih={200}><Loader size="sm" /></Center>
                ) : checkInToken.isError ? (
                  <Stack align="center" gap="xs">
                    <Text size="sm" c="red" ta="center">
                      {t("detail.errorDescription")}
                    </Text>
                    <Button size="compact-sm" variant="light" onClick={() => checkInToken.refetch()}>
                      {t("detail.retry")}
                    </Button>
                  </Stack>
                ) : checkInToken.data ? (
                  <div
                    style={{
                      padding: 12,
                      background: "white",
                      borderRadius: 12,
                      lineHeight: 0,
                    }}
                  >
                    <QRCodeSVG
                      value={checkInToken.data}
                      size={200}
                      level="M"
                      title={t("ariaTitle")}
                    />
                  </div>
                ) : null}
                <Stack gap={2} align="center">
                  <Text fw={800}>{selectedReservation.restaurantName}</Text>
                  <Text size="sm" c={uiColors.textSecondary}>
                    {formatDate(selectedReservation.date, "long")} ·{" "}
                    {selectedReservation.time} ·{" "}
                    {t("guestCount", {
                      count: selectedReservation.guests,
                    })}
                  </Text>
                </Stack>
                <Button
                  component={Link}
                  href={`/reservations/${selectedReservation.id}`}
                  variant="default"
                  fullWidth
                >
                  {t("home.details")}
                </Button>
                {confirmedReservations.length > 1 ? (
                  <Button
                    variant="subtle"
                    color="gray"
                    onClick={showQrList}
                  >
                    {t("home.back")}
                  </Button>
                ) : null}
              </Stack>
            ) : (
              <Stack gap="sm">
                {confirmedReservations.map((reservation) => (
                  <Card key={reservation.id} withBorder radius="md" p="sm">
                    <Group gap="sm" wrap="nowrap">
                      <Stack gap={2} style={{ flex: 1 }}>
                        <Text fw={750} size="sm">
                          {reservation.restaurantName}
                        </Text>
                        <Text size="xs" c={uiColors.textSecondary}>
                          {formatDate(reservation.date, "short")} ·{" "}
                          {reservation.time} ·{" "}
                          {t("guestCount", { count: reservation.guests })}
                        </Text>
                      </Stack>
                      <Button
                        size="compact-sm"
                        variant="light"
                        color="teal"
                        onClick={() => setPickedQrId(reservation.id)}
                      >
                        {t("home.showQr")}
                      </Button>
                    </Group>
                  </Card>
                ))}
              </Stack>
            )}
          </Modal>
        </>
      ) : null}

      <HeroBanner content={homeContent.data?.heroBanner} />

      <AvailableTodayStrip
        provinceCode={location.provinceCode}
        wardCode={location.wardCode}
        viewAllHref={`/restaurants?${restaurantParams({}).toString()}`}
      />

      <SectionTitle title={homeT("sections.specialCategories")} />

      <SimpleGrid cols={5} spacing="sm" verticalSpacing="sm">
        {categories.map((item) => {
          return (
            <Link
              key={item.label}
              href={`/restaurants?${restaurantParams({ category: item.slug }).toString()}`}
              style={{ textDecoration: "none", display: "block" }}
            >
              <SpecialCategories
                item={{
                  ...item,
                  label: homeT(`categories.${item.slug}`),
                }}
              />
            </Link>
          );
        })}
      </SimpleGrid>

      <Group justify="space-between" align="flex-end">
        <SectionTitle title={homeT("sections.exploreCity")} />
        <Text
          component={Link}
          href={`/restaurants?${restaurantParams({}).toString()}`}
          size="sm"
          fw={600}
          c={uiColors.brandPrimary}
          mb={4}
        >
          {homeT("sections.viewAll")}
        </Text>
      </Group>
      <CityTileGrid items={managedCityTiles} />

      <Box>
        <SectionTitle title={homeT("sections.sortBy")} />
        <ChipRow
          items={Object.keys(sortOptions)}
          onChange={(value) => openRestaurantList("sort", sortOptions[value])}
        />
      </Box>

      <Box>
        <SectionTitle title={homeT("sections.cuisine")} />
        <ChipRow
          items={Object.keys(cuisineOptions)}
          onChange={(value) => openRestaurantList("cuisine", cuisineOptions[value])}
        />
      </Box>

      <Box>
        <SectionTitle title={homeT("sections.priceRange")} />
        <ChipRow
          items={Object.keys(priceOptions)}
          onChange={(value) => openRestaurantList("price", priceOptions[value])}
          compact
        />
      </Box>
    </MobileShell>
  );
}

export function HomeScreen() {
  const t = useTranslations("Home");
  return (
    <Suspense
      fallback={
        <MobileShell
          title="Sibang Hankki"
          subtitle={t("loadingReservations")}
          bottomNav={<BottomNav activePath="/" />}
        >
          <Text>{t("loading")}</Text>
        </MobileShell>
      }
    >
      <HomeContent />
    </Suspense>
  );
}

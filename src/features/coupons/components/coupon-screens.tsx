"use client";

import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Box, Button, Divider, Group, Loader, Radio, SegmentedControl, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconChevronRight, IconTicket, IconToolsKitchen2 } from "@tabler/icons-react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { PrimaryActionButton, StatusBadge, SurfaceCard } from "@/components/ui";
import { useCustomerReservationState } from "@/features/reservations/hooks/use-customer-reservations";
import { uiColors, uiRadii } from "@/theme";
import { couponErrorCode } from "../data/coupon-api";
import { couponIneligibleReason, type Coupon, type CouponFunder, type CouponStatus } from "../domain/coupons";
import { useAttachCoupon, useMyCoupon, useMyCoupons } from "../hooks/use-coupons";
import { useCouponFormat } from "./coupon-format";

function QueryState({ isError }: { isError: boolean }) {
  const t = useTranslations("Coupons");
  return isError ? (
    <Text ta="center" c={uiColors.textSecondary}>{t("loadError")}</Text>
  ) : (
    <Group justify="center" py="xl"><Loader color="warmCoral" /></Group>
  );
}

export const funderStyle: Record<CouponFunder, { icon: typeof IconTicket; color: string; surface: string }> = {
  restaurant: { icon: IconToolsKitchen2, color: uiColors.brandPrimary, surface: uiColors.brandPrimarySubtle },
  platform: { icon: IconTicket, color: uiColors.statusSuccessText, surface: uiColors.statusSuccessSurface },
};

const statusTone = { available: "success", applied: "warning", used: "neutral", expired: "error" } as const;

type WalletTab = "available" | "used" | "expired";
// An applied coupon is still the customer's to use (or detach), so it stays on the first tab.
const tabOf = (status: CouponStatus): WalletTab => (status === "applied" ? "available" : status);

export function CouponWalletScreen() {
  const f = useCouponFormat();
  const { t } = f;
  const [tab, setTab] = useState<WalletTab>("available");
  const { data: coupons = [], isPending, isError } = useMyCoupons();
  const visible = coupons.filter((coupon) => tabOf(coupon.status) === tab);

  return (
    <MobileShell title={t("wallet.title")} backHref="/my" bottomNav={<BottomNav activePath="/my" />}>
      <SegmentedControl
        fullWidth
        color="warmCoral"
        value={tab}
        onChange={(value) => setTab(value as WalletTab)}
        data={[
          {
            value: "available",
            label: t("wallet.available", { count: coupons.filter((c) => tabOf(c.status) === "available").length }),
          },
          { value: "used", label: t("wallet.used") },
          { value: "expired", label: t("wallet.expired") },
        ]}
      />

      {isPending || isError ? (
        <QueryState isError={isError} />
      ) : visible.length === 0 ? (
        <Stack align="center" gap="xs" py="md">
          <Text ta="center" c={uiColors.textSecondary}>{t("wallet.empty")}</Text>
          {tab === "available" ? (
            <Button component={Link} href="/restaurants" variant="light" color="warmCoral">
              {t("wallet.browse")}
            </Button>
          ) : null}
        </Stack>
      ) : (
        visible.map((coupon) => {
          const style = funderStyle[coupon.fundedBy];
          const FunderIcon = style.icon;
          const usable = coupon.status === "available" || coupon.status === "applied";
          const conditions = f.conditions(coupon.discount, coupon.minSpend);
          return (
            // Whole ticket is the tap target; the chevron is only the visual cue.
            <Link key={coupon.id} href={`/my/coupons/${coupon.id}`} style={{ color: "inherit", textDecoration: "none" }}>
              <SurfaceCard p={0} style={{ overflow: "hidden", opacity: usable ? 1 : 0.6 }}>
                <Group gap={0} wrap="nowrap" align="stretch">
                  <Box w={64} style={{ background: style.surface, display: "flex", alignItems: "center", justifyContent: "center", borderRight: `2px dashed ${uiColors.border}` }}>
                    <FunderIcon size={28} color={style.color} />
                  </Box>
                  <Stack gap={4} p="md" style={{ flex: 1, minWidth: 0 }}>
                    <Group justify="space-between" wrap="nowrap">
                      <Text size="xs" fw={800} c={style.color}>{t(`funder.${coupon.fundedBy}`)}</Text>
                      {coupon.status !== "available" ? (
                        <StatusBadge tone={statusTone[coupon.status]}>{t(`status.${coupon.status}`)}</StatusBadge>
                      ) : null}
                    </Group>
                    <Title order={3}>{coupon.title}</Title>
                    <Text size="sm" fw={700}>{f.discount(coupon.discount)}</Text>
                    <Text size="sm">{coupon.restaurantName ?? t("scope.platform")}</Text>
                    {conditions.length ? <Text size="sm" c={uiColors.textSecondary}>{conditions.join(" · ")}</Text> : null}
                    <Group justify="space-between" mt={4} wrap="nowrap">
                      <Text size="xs" c={uiColors.textMuted}>{f.validUntil(coupon.validUntil)}</Text>
                      <IconChevronRight size={18} color={uiColors.brandPrimary} style={{ flexShrink: 0 }} aria-hidden />
                    </Group>
                  </Stack>
                </Group>
              </SurfaceCard>
            </Link>
          );
        })
      )}
    </MobileShell>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between" wrap="nowrap" align="flex-start">
      <Text size="sm" c={uiColors.textSecondary}>{label}</Text>
      <Text size="sm" fw={700} ta="right">{value}</Text>
    </Group>
  );
}

export function CouponDetailScreen({ couponId }: { couponId: string }) {
  const f = useCouponFormat();
  const { t, money } = f;
  const { data: coupon, isPending, isError } = useMyCoupon(couponId);
  if (coupon === null) notFound();
  if (isPending || isError || !coupon) {
    return (
      <MobileShell title={t("wallet.title")} backHref="/my/coupons" bottomNav={<BottomNav activePath="/my" />}>
        <QueryState isError={isError} />
      </MobileShell>
    );
  }

  const style = funderStyle[coupon.fundedBy];
  const FunderIcon = style.icon;
  const usable = coupon.status === "available" || coupon.status === "applied";
  const rows = [
    { label: t("detail.discount"), value: f.discount(coupon.discount) },
    { label: t("detail.validDates"), value: f.validRange(coupon.validFrom, coupon.validUntil) },
    coupon.minSpend ? { label: t("detail.minSpend"), value: money(coupon.minSpend) } : null,
    coupon.discount.type === "percent" && coupon.discount.max
      ? { label: t("detail.maxDiscount"), value: money(coupon.discount.max) }
      : null,
    { label: t("detail.whereToUse"), value: coupon.restaurantName ?? t("scope.platform") },
    coupon.usedAt ? { label: t("detail.usedAt"), value: f.date(coupon.usedAt) } : null,
  ].filter((row) => row !== null);

  return (
    <MobileShell title={t(`detail.header.${coupon.fundedBy}`)} backHref="/my/coupons" bottomNav={<BottomNav activePath="/my" />}>
      <SurfaceCard p="xl" style={{ background: style.surface, opacity: usable ? 1 : 0.7 }}>
        <Stack align="center" gap="xs">
          <ThemeIcon size={56} radius="xl" variant="white">
            <FunderIcon size={30} color={style.color} />
          </ThemeIcon>
          <Text size="xs" fw={800} c={style.color}>{t(`funder.${coupon.fundedBy}`)}</Text>
          <Title order={2} ta="center">{coupon.title}</Title>
          {coupon.description ? <Text size="sm" ta="center" c={uiColors.textSecondary}>{coupon.description}</Text> : null}
        </Stack>
      </SurfaceCard>

      <SurfaceCard p="md">
        <Stack gap="xs">
          <Group justify="space-between">
            <Text fw={800}>{t("detail.status")}</Text>
            <StatusBadge tone={statusTone[coupon.status]}>{t(`status.${coupon.status}`)}</StatusBadge>
          </Group>
          <Text size="sm" c={uiColors.textSecondary}>{t("detail.linked")}</Text>
          <Divider my={4} />
          {rows.map((row) => <DetailRow key={row.label} {...row} />)}
        </Stack>
      </SurfaceCard>

      <SurfaceCard p="md">
        <Stack gap="xs">
          <Text fw={800}>{t("detail.howToUse")}</Text>
          <Text size="sm">{t("howToUse")}</Text>
          <Text size="sm" c={uiColors.textSecondary}>{t("detail.noStacking")}</Text>
        </Stack>
      </SurfaceCard>

      {coupon.status === "applied" && coupon.reservationId ? (
        <Button component={Link} href={`/reservations/${coupon.reservationId}`} color="warmCoral" size="lg" fullWidth radius={uiRadii.control}>
          {t("detail.viewReservation")}
        </Button>
      ) : coupon.status === "available" ? (
        <Button
          component={Link}
          href={coupon.restaurantSlug ? `/restaurants/${coupon.restaurantSlug}` : "/reservations"}
          color="warmCoral"
          size="lg"
          fullWidth
          radius={uiRadii.control}
        >
          {coupon.restaurantSlug ? t("detail.bookRestaurant") : t("detail.pickReservation")}
        </Button>
      ) : null}
    </MobileShell>
  );
}

const attachErrorKeys: Partial<Record<string, string>> = {
  COUPON_NOT_APPLICABLE: "notApplicable",
  COUPON_EXPIRED: "expired",
  COUPON_NOT_AVAILABLE: "notAvailable",
  COUPON_ALREADY_USED: "notAvailable",
  COUPON_RESERVATION_STATE: "reservationState",
};

/** Pick one wallet coupon for an upcoming account reservation; staff confirm it at check-in. */
export function ApplyCouponScreen({ reservationId }: { reservationId: string }) {
  const f = useCouponFormat();
  const { t } = f;
  const router = useRouter();
  const { reservation, isLoading } = useCustomerReservationState(reservationId);
  const coupons = useMyCoupons();
  const attach = useAttachCoupon(reservationId);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const backHref = `/reservations/${reservationId}`;

  if (isLoading || coupons.isPending || coupons.isError) {
    return (
      <MobileShell title={t("apply.title")} backHref={backHref} bottomNav={<BottomNav activePath="/reservations" />}>
        <QueryState isError={coupons.isError} />
      </MobileShell>
    );
  }
  if (!reservation?.accountLinked) notFound();

  const booking = {
    restaurantSlug: reservation.restaurantSlug,
    // Same fixed +07:00 the rest of the app uses for restaurant-local dates (Vietnam has no DST).
    startsAt: `${reservation.date}T${reservation.time}:00+07:00`,
  };
  // The coupon already on this reservation is shown as the current choice.
  const options = coupons.data
    .filter((coupon) => coupon.status === "available" || coupon.reservationId === reservationId)
    .map((coupon) => ({
      coupon,
      reason: coupon.reservationId === reservationId ? null : couponIneligibleReason(coupon, booking),
    }))
    .sort((a, b) => Number(a.reason !== null) - Number(b.reason !== null));
  const currentId = reservation.coupon?.couponId ?? null;
  const selectedId = pickedId ?? currentId ?? options.find((option) => option.reason === null)?.coupon.id ?? null;
  const errorKey = attach.isError ? attachErrorKeys[couponErrorCode(attach.error) ?? ""] ?? "generic" : null;

  return (
    <MobileShell title={t("apply.title")} backHref={backHref} bottomNav={<BottomNav activePath="/reservations" />}>
      <SurfaceCard p="md">
        <Stack gap={4}>
          <Title order={3}>{reservation.restaurantName}</Title>
          <Text size="sm" c={uiColors.textSecondary}>
            {f.date(booking.startsAt)} · {reservation.time} · {t("apply.guests", { count: reservation.guests })}
          </Text>
        </Stack>
      </SurfaceCard>

      {options.length === 0 ? (
        <Stack align="center" gap="xs" py="md">
          <Text ta="center" c={uiColors.textSecondary}>{t("apply.none")}</Text>
          <Button component={Link} href={`/restaurants/${reservation.restaurantSlug}`} variant="light" color="warmCoral">
            {t("apply.findCoupons")}
          </Button>
        </Stack>
      ) : (
        <Radio.Group value={selectedId} onChange={setPickedId} aria-label={t("apply.title")}>
          <Stack gap="sm">
            {options.map(({ coupon, reason }) => (
              <CouponOption key={coupon.id} coupon={coupon} reason={reason} current={coupon.id === currentId} />
            ))}
          </Stack>
        </Radio.Group>
      )}

      <Group gap={6} wrap="nowrap" align="flex-start">
        <IconTicket size={16} color={uiColors.textMuted} />
        <Text size="xs" c={uiColors.textMuted}>{t("apply.note")}</Text>
      </Group>

      {errorKey ? <Alert color="red" role="alert">{t(`apply.error.${errorKey}`)}</Alert> : null}

      <PrimaryActionButton
        color="warmCoral"
        size="lg"
        disabled={!selectedId || selectedId === currentId}
        loading={attach.isPending}
        onClick={() =>
          selectedId &&
          attach.mutate(selectedId, {
            onSuccess: () => {
              notifications.show({ message: t("apply.applied"), color: "teal" });
              router.push(backHref);
            },
          })
        }
      >
        {t("apply.submit")}
      </PrimaryActionButton>
    </MobileShell>
  );
}

function CouponOption({ coupon, reason, current }: { coupon: Coupon; reason: string | null; current: boolean }) {
  const f = useCouponFormat();
  const { t } = f;
  return (
    <Radio.Card value={coupon.id} disabled={reason !== null} radius="lg" p="md" style={{ opacity: reason ? 0.55 : 1 }}>
      <Group wrap="nowrap" align="flex-start">
        <Radio.Indicator />
        <Stack gap={2} style={{ flex: 1 }}>
          <Text fw={800}>{coupon.title}</Text>
          <Text size="sm" fw={700}>{f.discount(coupon.discount)}</Text>
          <Text size="sm" c={uiColors.textSecondary}>
            {[coupon.restaurantName ?? t("scope.platform"), ...f.conditions(coupon.discount, coupon.minSpend)].join(" · ")}
          </Text>
          {reason ? (
            <Text size="xs" c={uiColors.textMuted}>{t(`apply.reason.${reason}`)}</Text>
          ) : current ? (
            <StatusBadge tone="warning" style={{ alignSelf: "flex-start" }}>{t("apply.current")}</StatusBadge>
          ) : null}
        </Stack>
      </Group>
    </Radio.Card>
  );
}

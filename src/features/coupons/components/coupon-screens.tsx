"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Box, Button, Divider, Group, Loader, Radio, SegmentedControl, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconCake, IconChevronRight, IconShoppingBag, IconTicket, IconToolsKitchen2 } from "@tabler/icons-react";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { PrimaryActionButton, StatusBadge, SurfaceCard } from "@/components/ui";
import { uiColors, uiRadii } from "@/theme";
import type { Coupon, CouponStatus } from "../domain/coupons";
import { demoReservationDraft } from "../data/demo-coupon-api";
import { useApplyCoupon, useCouponEligibility, useMyCoupon, useMyCoupons } from "../hooks/use-coupons";

function useCouponFormat() {
  const t = useTranslations("Coupons");
  const locale = useLocale();
  const money = (value: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value);
  const date = (value: string) =>
    new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));

  return {
    t,
    money,
    where: (coupon: Coupon) =>
      coupon.scope === "shop" ? t("scope.shop") : coupon.restaurantName ?? t("scope.dineIn"),
    condition: (coupon: Coupon) =>
      coupon.minSpend
        ? t("condition.minSpend", { amount: money(coupon.minSpend) })
        : coupon.discount.type === "percent" && coupon.discount.max
          ? t("condition.maxDiscount", { amount: money(coupon.discount.max) })
          : null,
    dates: (coupon: Coupon) =>
      coupon.validFrom ? `${date(coupon.validFrom)} - ${date(coupon.validUntil)}` : date(coupon.validUntil),
    validity: (coupon: Coupon) =>
      coupon.validFrom
        ? t("validRange", { from: date(coupon.validFrom), until: date(coupon.validUntil) })
        : t("validUntil", { date: date(coupon.validUntil) }),
  };
}

function QueryState({ isError }: { isError: boolean }) {
  const t = useTranslations("Coupons");
  return isError ? (
    <Text ta="center" c={uiColors.textSecondary}>{t("loadError")}</Text>
  ) : (
    <Group justify="center" py="xl"><Loader color="warmCoral" /></Group>
  );
}

const kindStyle = {
  restaurant: { icon: IconToolsKitchen2, color: uiColors.brandPrimary, surface: uiColors.brandPrimarySubtle },
  birthday: { icon: IconCake, color: uiColors.accentVipText, surface: uiColors.accentVipSurface },
  shop: { icon: IconShoppingBag, color: uiColors.statusSuccessText, surface: uiColors.statusSuccessSurface },
} as const;

const statusTone = { available: "success", used: "neutral", expired: "error" } as const;

export function CouponWalletScreen() {
  const f = useCouponFormat();
  const { t } = f;
  const [status, setStatus] = useState<CouponStatus>("available");
  const { data: coupons = [], isPending, isError } = useMyCoupons();
  const count = (value: CouponStatus) => coupons.filter((coupon) => coupon.status === value).length;
  const visible = coupons.filter((coupon) => coupon.status === status);

  return (
    <MobileShell title={t("wallet.title")} backHref="/my" bottomNav={<BottomNav activePath="/my" />}>
      <Title order={2}>{t("wallet.heading")}</Title>
      <SegmentedControl
        fullWidth
        color="warmCoral"
        value={status}
        onChange={(value) => setStatus(value as CouponStatus)}
        data={[
          { value: "available", label: t("wallet.available", { count: count("available") }) },
          { value: "used", label: t("wallet.used") },
          { value: "expired", label: t("wallet.expired") },
        ]}
      />

      {isPending || isError ? (
        <QueryState isError={isError} />
      ) : visible.length === 0 ? (
        <Text ta="center" c={uiColors.textSecondary}>{t("wallet.empty")}</Text>
      ) : (
        visible.map((coupon) => {
          const condition = f.condition(coupon);
          const kind = kindStyle[coupon.kind];
          const KindIcon = kind.icon;
          const active = coupon.status === "available";
          return (
            // Whole ticket is the tap target; "View details" is only the visual cue.
            <Link key={coupon.id} href={`/my/coupons/${coupon.id}`} style={{ color: "inherit", textDecoration: "none" }}>
              <SurfaceCard p={0} style={{ overflow: "hidden", opacity: active ? 1 : 0.6 }}>
                <Group gap={0} wrap="nowrap" align="stretch">
                  <Box w={64} style={{ background: kind.surface, display: "flex", alignItems: "center", justifyContent: "center", borderRight: `2px dashed ${uiColors.border}` }}>
                    <KindIcon size={28} color={kind.color} />
                  </Box>
                  <Stack gap={4} p="md" style={{ flex: 1, minWidth: 0 }}>
                    <Group justify="space-between" wrap="nowrap">
                      <Text size="xs" fw={800} tt="uppercase" c={kind.color}>{t(`kind.${coupon.kind}`)}</Text>
                      {!active ? <StatusBadge tone={statusTone[coupon.status]}>{t(`status.${coupon.status}`)}</StatusBadge> : null}
                    </Group>
                    <Title order={3}>{coupon.title}</Title>
                    <Text size="sm">{f.where(coupon)}</Text>
                    {condition ? <Text size="sm" c={uiColors.textSecondary}>{condition}</Text> : null}
                    <Group justify="space-between" mt={4} wrap="nowrap">
                      <Text size="xs" c={uiColors.textMuted}>{f.validity(coupon)}</Text>
                      <Group gap={2} wrap="nowrap">
                        <Text size="sm" fw={700} c={uiColors.brandPrimary}>{t("viewDetails")}</Text>
                        <IconChevronRight size={16} color={uiColors.brandPrimary} />
                      </Group>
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

  const kind = kindStyle[coupon.kind];
  const KindIcon = kind.icon;
  const active = coupon.status === "available";
  const rows = [
    { label: t("detail.validDates"), value: f.dates(coupon) },
    coupon.minSpend ? { label: t("detail.minSpend"), value: money(coupon.minSpend) } : null,
    coupon.discount.type === "percent" && coupon.discount.max
      ? { label: t("detail.maxDiscount"), value: money(coupon.discount.max) }
      : null,
    { label: t("detail.whereToUse"), value: f.where(coupon) },
    { label: t("detail.usesAvailable"), value: active ? "1" : "0" },
  ].filter((row) => row !== null);

  return (
    <MobileShell title={t(`detail.header.${coupon.kind}`)} backHref="/my/coupons" bottomNav={<BottomNav activePath="/my" />}>
      <SurfaceCard p="xl" style={{ background: kind.surface, opacity: active ? 1 : 0.7 }}>
        <Stack align="center" gap="xs">
          <ThemeIcon size={56} radius="xl" variant="white">
            <KindIcon size={30} color={kind.color} />
          </ThemeIcon>
          <Text size="xs" fw={800} tt="uppercase" c={kind.color}>{t(`kind.${coupon.kind}`)}</Text>
          {coupon.kind === "birthday" ? <Text fw={800} c={kind.color}>{t("detail.birthdayTagline")}</Text> : null}
          <Title order={2} ta="center">{coupon.title}</Title>
          <Text size="sm" ta="center" c={uiColors.textSecondary}>{coupon.description}</Text>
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
          <Text size="sm">{coupon.scope === "shop" ? t("howToUse.shop") : t("howToUse.restaurant")}</Text>
          <Text size="sm" c={uiColors.textSecondary}>{t("detail.noStacking")}</Text>
        </Stack>
      </SurfaceCard>

      {active ? (
        <Button
          component={Link}
          href={coupon.scope === "shop" ? "/shop" : "/my/coupons/apply"}
          color="warmCoral"
          size="lg"
          fullWidth
          radius={uiRadii.control}
        >
          {coupon.scope === "shop" ? t("detail.goToShop") : t("detail.findTime")}
        </Button>
      ) : null}
    </MobileShell>
  );
}

export function ApplyCouponScreen() {
  const f = useCouponFormat();
  const { t, money } = f;
  const locale = useLocale();
  const draft = demoReservationDraft;
  const subtotal = draft.menu.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const coupons = useMyCoupons();
  const eligibility = useCouponEligibility({ restaurantSlug: draft.restaurantSlug, subtotal, reservationId: draft.reservationId });
  const applyCoupon = useApplyCoupon();
  const checks = new Map((eligibility.data ?? []).map((check) => [check.couponId, check]));
  const options = (coupons.data ?? []).filter((coupon) => coupon.status === "available" && checks.has(coupon.id));
  const [pickedId, setPickedId] = useState<string | null>(null);
  // Default to the first eligible coupon until the customer picks one.
  const selectedId = pickedId ?? options.find((coupon) => checks.get(coupon.id)?.reason === null)?.id ?? null;
  const selected = options.find((coupon) => coupon.id === selectedId) ?? null;
  const discount = selected ? checks.get(selected.id)?.discountAmount ?? 0 : 0;
  const bookingDate = new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(draft.startsAt));

  return (
    <MobileShell title={t("apply.title")} backHref="/my/coupons" bottomNav={<BottomNav activePath="/reservations" />}>
      <SurfaceCard p="md">
        <Stack gap={4}>
          <Title order={3}>{draft.restaurantName}</Title>
          <Text size="sm" c={uiColors.textSecondary}>
            {bookingDate} · {t("apply.guests", { count: draft.partySize })}
          </Text>
        </Stack>
      </SurfaceCard>

      <SurfaceCard p="md">
        <Group justify="space-between">
          <Text fw={700}>{t("apply.selectedMenu")}</Text>
          <Text fw={800}>{money(subtotal)}</Text>
        </Group>
        {draft.menu.map((item) => (
          <Text key={item.name} size="sm" c={uiColors.textSecondary}>
            {item.name} × {item.quantity}
          </Text>
        ))}
      </SurfaceCard>

      {coupons.isPending || eligibility.isPending || coupons.isError || eligibility.isError ? (
        <QueryState isError={coupons.isError || eligibility.isError} />
      ) : (
      <Radio.Group value={selectedId} onChange={setPickedId} aria-label={t("apply.title")}>
        <Stack gap="sm">
          {options.map((coupon) => {
            const reason = checks.get(coupon.id)?.reason ?? null;
            const condition = f.condition(coupon);
            return (
              <Radio.Card key={coupon.id} value={coupon.id} disabled={reason !== null} radius="lg" p="md"
                style={{ opacity: reason ? 0.55 : 1 }}>
                <Group wrap="nowrap" align="flex-start">
                  <Radio.Indicator />
                  <Stack gap={2} style={{ flex: 1 }}>
                    <Text fw={800}>{coupon.title}</Text>
                    <Text size="sm" c={uiColors.textSecondary}>
                      {[f.where(coupon), condition].filter(Boolean).join(" · ")}
                    </Text>
                    {reason ? (
                      <Text size="xs" c={uiColors.textMuted}>{t(`apply.reason.${reason}`)}</Text>
                    ) : (
                      <StatusBadge tone="success" style={{ alignSelf: "flex-start" }}>{t("apply.eligible")}</StatusBadge>
                    )}
                  </Stack>
                </Group>
              </Radio.Card>
            );
          })}
        </Stack>
      </Radio.Group>
      )}

      <SurfaceCard p="md">
        <Stack gap="xs">
          <Group justify="space-between">
            <Text size="sm">{t("apply.subtotal")}</Text>
            <Text size="sm">{money(subtotal)}</Text>
          </Group>
          <Group justify="space-between">
            <Text size="sm">{t("apply.discount")}</Text>
            <Text size="sm" c={uiColors.brandPrimary}>
              {selected?.discount.type === "item" ? t("apply.freeItem") : "- " + money(discount)}
            </Text>
          </Group>
          <Divider />
          <Group justify="space-between">
            <Text fw={800}>{t("apply.payAtRestaurant")}</Text>
            <Text fw={800}>{money(subtotal - discount)}</Text>
          </Group>
        </Stack>
      </SurfaceCard>

      <Group gap={6} wrap="nowrap" align="flex-start">
        <IconTicket size={16} color={uiColors.textMuted} />
        <Text size="xs" c={uiColors.textMuted}>{t("apply.note")}</Text>
      </Group>

      <PrimaryActionButton
        color="warmCoral"
        size="lg"
        disabled={!selected}
        loading={applyCoupon.isPending}
        onClick={() =>
          selected &&
          applyCoupon.mutate(
            { reservationId: draft.reservationId, couponId: selected.id },
            {
              onSuccess: () => notifications.show({ message: t("apply.applied"), color: "teal" }),
              onError: () => notifications.show({ message: t("apply.applyError"), color: "red" }),
            },
          )
        }
      >
        {t("apply.submit")}
      </PrimaryActionButton>
    </MobileShell>
  );
}

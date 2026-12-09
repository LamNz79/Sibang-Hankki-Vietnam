"use client";

import { Badge, Group, Stack, Text } from "@mantine/core";
import { useFormatter, useTranslations } from "next-intl";
import type { ReservationCouponRecord } from "@/features/coupons/data/contract";
import { mapDiscount } from "@/features/coupons/data/coupon-records";
import { couponDiscountAmount } from "@/features/coupons/domain/coupons";
import type { ReservationPreOrder } from "@/features/reservations/types";
import { uiColors } from "@/theme";

const statusColors: Record<ReservationPreOrder["status"], string> = {
  SUBMITTED: "yellow",
  ACCEPTED: "green",
  DECLINED: "red",
  CANCELLED: "gray",
};

/** Snapshotted dishes, subtotal and status of a pay-at-restaurant pre-order. */
export function PreOrderSummary({ preOrder, coupon }: { preOrder: ReservationPreOrder; coupon?: ReservationCouponRecord }) {
  const format = useFormatter();
  const t = useTranslations("PreOrder");
  // Locale separators: 504.000 in vi, 504,000 in en/ko.
  const money = (value: number) => `${format.number(value)} ${preOrder.currency}`;
  // Estimate only while the coupon waits for check-in; staff confirm it on the real bill.
  const estimating = coupon?.status === "APPLIED" && (preOrder.status === "SUBMITTED" || preOrder.status === "ACCEPTED");
  const belowMinSpend = estimating && coupon.minSpend !== null && preOrder.subtotal < coupon.minSpend;
  const discount = estimating && !belowMinSpend ? couponDiscountAmount(mapDiscount(coupon), preOrder.subtotal) : 0;

  return (
    <Stack gap={6}>
      <Group justify="space-between" gap="xs">
        <Badge color={statusColors[preOrder.status]} variant="light" maw="100%">
          {t(`status.${preOrder.status}`)}
        </Badge>
        <Text size="xs" c={uiColors.textSecondary}>
          {t("payAtRestaurant")}
        </Text>
      </Group>
      {preOrder.items.map((item, index) => (
        <Group key={`${item.menuId ?? item.name}-${index}`} justify="space-between" wrap="nowrap">
          {/* Quantity first so a long dish name truncates without hiding it. */}
          <Text size="sm" lineClamp={1}>
            {item.quantity} × {item.name}
          </Text>
          <Text size="sm" c={uiColors.textSecondary} style={{ whiteSpace: "nowrap" }}>
            {money(item.lineTotal)}
          </Text>
        </Group>
      ))}
      <Group justify="space-between" wrap="nowrap" pt={4} style={{ borderTop: `1px solid ${uiColors.border}` }}>
        <Text size="sm" fw={700}>{t("subtotal")}</Text>
        <Text size="sm" fw={800} c={uiColors.brandPrimary} style={{ whiteSpace: "nowrap" }}>
          {money(preOrder.subtotal)}
        </Text>
      </Group>
      {estimating && coupon ? (
        belowMinSpend ? (
          <Text size="xs" c={uiColors.textSecondary}>
            {t("coupon.belowMinSpend", { title: coupon.title, amount: money(coupon.minSpend ?? 0) })}
          </Text>
        ) : (
          <>
            <Group justify="space-between" wrap="nowrap">
              <Text size="sm" lineClamp={1}>{t("coupon.discount")}</Text>
              <Text size="sm" c="green.8" style={{ whiteSpace: "nowrap" }}>−{money(discount)}</Text>
            </Group>
            <Group justify="space-between" wrap="nowrap">
              <Text size="sm" fw={700}>{t("coupon.estimatedTotal")}</Text>
              <Text size="sm" fw={800} style={{ whiteSpace: "nowrap" }}>{money(preOrder.subtotal - discount)}</Text>
            </Group>
            <Text size="xs" c={uiColors.textSecondary}>{t("coupon.note")}</Text>
          </>
        )
      ) : null}
      {preOrder.status === "DECLINED" && preOrder.declineReason ? (
        <Text size="xs" c="red">
          {t("declineReason", { reason: preOrder.declineReason })}
        </Text>
      ) : null}
    </Stack>
  );
}

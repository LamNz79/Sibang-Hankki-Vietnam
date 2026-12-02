"use client";

import { Badge, Group, NumberFormatter, Stack, Text } from "@mantine/core";
import { useTranslations } from "next-intl";
import type { ReservationPreOrder } from "@/features/reservations/types";
import { uiColors } from "@/theme";

const statusColors: Record<ReservationPreOrder["status"], string> = {
  SUBMITTED: "yellow",
  ACCEPTED: "green",
  DECLINED: "red",
  CANCELLED: "gray",
};

/** Snapshotted dishes, subtotal and status of a pay-at-restaurant pre-order. */
export function PreOrderSummary({ preOrder }: { preOrder: ReservationPreOrder }) {
  const t = useTranslations("PreOrder");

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
            <NumberFormatter value={item.lineTotal} thousandSeparator suffix={` ${preOrder.currency}`} />
          </Text>
        </Group>
      ))}
      <Group justify="space-between" wrap="nowrap" pt={4} style={{ borderTop: `1px solid ${uiColors.border}` }}>
        <Text size="sm" fw={700}>{t("subtotal")}</Text>
        <Text size="sm" fw={800} c={uiColors.brandPrimary} style={{ whiteSpace: "nowrap" }}>
          <NumberFormatter value={preOrder.subtotal} thousandSeparator suffix={` ${preOrder.currency}`} />
        </Text>
      </Group>
      {preOrder.status === "DECLINED" && preOrder.declineReason ? (
        <Text size="xs" c="red">
          {t("declineReason", { reason: preOrder.declineReason })}
        </Text>
      ) : null}
    </Stack>
  );
}

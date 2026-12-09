"use client";

import { Card, Divider, Stack, Text } from "@mantine/core";
import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { PreOrderSummary } from "@/features/reservations/components/pre-order-summary";
import type { CustomerReservation } from "@/features/reservations/types";
import { restaurantTimeZone, toRestaurantDate } from "@/lib/date-time";
import { uiColors } from "@/theme";

type DetailRowProps = {
  label: string;
  value?: string;
  children?: ReactNode;
};

type ReservationInformationCardProps = {
  reservation: CustomerReservation;
};

/** Renders one labeled reservation detail. */
function DetailRow({ label, value, children }: DetailRowProps) {
  return (
    <Stack gap={1} py="sm">
      <Text size="xs" c={uiColors.textSecondary}>
        {label}
      </Text>
      {value ? (
        <Text size="sm" fw={700} c={uiColors.textPrimary}>
          {value}
        </Text>
      ) : null}
      {children}
    </Stack>
  );
}

/** Displays the requested date, party, pre-order, and special request. */
export function ReservationInformationCard({
  reservation,
}: ReservationInformationCardProps) {
  const format = useFormatter();
  const t = useTranslations("CustomerReservationDetails.information");

  return (
    <Card
      radius="lg"
      px="md"
      py={0}
      style={{
        border: `1px solid ${uiColors.border}`,
        background: uiColors.surface,
      }}
    >
      <DetailRow
        label={t("date")}
        value={format.dateTime(toRestaurantDate(reservation.date), {
          weekday: "long",
          year: "numeric",
          month: "short",
          day: "numeric",
          timeZone: restaurantTimeZone,
        })}
      />
      <Divider color={uiColors.border} />
      <DetailRow
        label={t("timeGuests")}
        value={`${reservation.time} · ${t("guestCount", { count: reservation.guests })}`}
      />
      <Divider color={uiColors.border} />
      <DetailRow
        label={t("preOrder")}
        value={reservation.preOrder ?? (reservation.menuPreOrder ? undefined : t("noPreOrder"))}
      >
        {reservation.menuPreOrder ? (
          <PreOrderSummary preOrder={reservation.menuPreOrder} coupon={reservation.coupon} />
        ) : null}
      </DetailRow>
      <Divider color={uiColors.border} />
      <DetailRow
        label={t("request")}
        value={reservation.specialRequest ?? t("noRequest")}
      />
    </Card>
  );
}

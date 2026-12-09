"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Alert, Card, SimpleGrid, Stack, Text } from "@mantine/core";
import {
  IconCheck,
  IconCircleCheck,
  IconSofa,
  IconUserCheck,
} from "@tabler/icons-react";
import { ChoiceButton } from "@/components/ui";
import { OwnerReservationCouponCard } from "@/features/coupons/components/owner-reservation-coupon-card";
import { findOwnerGuest } from "@/features/owner/data/owner-guests";
import {
  useOwnerReservation,
  useOwnerReservationActions,
  useOwnerReservations,
} from "@/features/owner/hooks/use-owner-reservations";
import { OwnerShell } from "@/features/owner/shared";
import { VisitStatus } from "@/features/reservations/types";
import { uiColors } from "@/theme";
import { OwnerReservationSummaryCard } from "./owner-reservation-summary-card";
import { OwnerServiceNotesCard } from "./owner-service-notes-card";

const arrivalStatuses: Array<{
  value: VisitStatus;
  icon: typeof IconCheck;
}> = [
  { value: VisitStatus.Expected, icon: IconCheck },
  { value: VisitStatus.Arrived, icon: IconUserCheck },
  { value: VisitStatus.Seated, icon: IconSofa },
  { value: VisitStatus.Completed, icon: IconCircleCheck },
];

export function OwnerGuestArrivalScreen() {
  const t = useTranslations("OwnerCheckIn.arrival");
  const tDetails = useTranslations("OwnerReservationDetails");
  const params = useParams<{ id: string }>();
  const { reservation, isPending } = useOwnerReservation(params.id);
  const actions = useOwnerReservationActions(params.id);
  const history = useOwnerReservations();
  const guest = useMemo(
    () => (reservation ? findOwnerGuest(history.reservations, reservation) : undefined),
    [history.reservations, reservation],
  );

  if (isPending) {
    return (
      <OwnerShell title={t("title")} backHref="/owner">
        <Card p="xl">
          <Text fw={700}>{tDetails("loading")}</Text>
        </Card>
      </OwnerShell>
    );
  }

  if (!reservation) {
    return (
      <OwnerShell title={t("title")} backHref="/owner">
        <Card p="xl">
          <Text fw={700}>{t("notFound")}</Text>
        </Card>
      </OwnerShell>
    );
  }

  return (
    <OwnerShell
      title={t("title")}
      eyebrow={t("eyebrow")}
      backHref={`/owner/reservations/${reservation.id}`}
    >
      <Stack gap="md">
        <OwnerReservationSummaryCard
          reservation={reservation}
          status={
            reservation.visitStatus === VisitStatus.Expected
              ? reservation.reservationStatus
              : reservation.visitStatus
          }
        />

        {reservation.coupon ? (
          <OwnerReservationCouponCard
            reservationId={reservation.id}
            coupon={reservation.coupon}
            arrived={[VisitStatus.Arrived, VisitStatus.Seated, VisitStatus.Completed].includes(reservation.visitStatus)}
          />
        ) : null}

        <OwnerServiceNotesCard note={reservation.note} />

        <Stack gap="sm">
          <Text fw={800}>{t("visitStatus")}</Text>
          <SimpleGrid cols={2} spacing="sm">
            {arrivalStatuses.map((option) => {
              const StatusIcon = option.icon;
              const canSelect =
                (reservation.visitStatus === VisitStatus.Arrived &&
                  option.value === VisitStatus.Seated) ||
                (reservation.visitStatus === VisitStatus.Seated &&
                  option.value === VisitStatus.Completed);
              return (
                <ChoiceButton
                  key={option.value}
                  selected={reservation.visitStatus === option.value}
                  disabled={!canSelect || actions.isPending}
                  loading={actions.isPending && canSelect}
                  onClick={() => {
                    if (option.value === VisitStatus.Seated) actions.seat();
                    if (option.value === VisitStatus.Completed) actions.complete();
                  }}
                  leftSection={<StatusIcon size={17} />}
                >
                  {t(`statuses.${option.value}`)}
                </ChoiceButton>
              );
            })}
          </SimpleGrid>
          {actions.isError ? (
            <Alert color="red">{t("updateError")}</Alert>
          ) : null}
        </Stack>

        {/* Counted from this restaurant's own bookings; hidden until they load rather than showing zeros. */}
        {guest ? (
          <Stack gap="sm">
            <Text fw={800}>{t("guestHistory")}</Text>
            <SimpleGrid cols={3} spacing={0}>
              {[
                [t("bookings"), String(guest.reservations)],
                [t("visits"), String(guest.visits)],
                [t("noShows"), String(guest.noShows)],
              ].map(([label, value]) => (
                <Card
                  key={label}
                  radius={0}
                  p="md"
                  style={{
                    background: uiColors.surface,
                    border: `1px solid ${uiColors.border}`,
                  }}
                >
                  <Stack gap={3} align="center">
                    <Text size="xs" c={uiColors.textSecondary} ta="center">
                      {label}
                    </Text>
                    <Text fw={800}>{value}</Text>
                  </Stack>
                </Card>
              ))}
            </SimpleGrid>
          </Stack>
        ) : null}
      </Stack>
    </OwnerShell>
  );
}

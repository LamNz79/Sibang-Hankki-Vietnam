"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Button, Card, Center, Loader, Stack, Text } from "@mantine/core";
import { useTranslations } from "next-intl";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { ReservationCouponCard } from "@/features/coupons/components/reservation-coupon-card";
import {
  getReservationReference,
  getReservationStatusFlags,
} from "@/features/reservations/domain/selectors";
import {
  useCancelCustomerReservation,
  useCustomerReservationState,
} from "@/features/reservations/hooks/use-customer-reservations";
import { uiColors } from "@/theme";
import { CustomerAlternativeProposalCard } from "./customer-alternative-proposal-card";
import { CustomerChangeRequestCard } from "./customer-change-request-card";
import { ReservationCheckInCard } from "./reservation-check-in-card";
import { ReservationDetailActions } from "./reservation-detail-actions";
import { ReservationInformationCard } from "./reservation-information-card";
import { ReservationReferenceCard } from "./reservation-reference-card";
import { ReservationRestaurantCard } from "./reservation-restaurant-card";
import { ReservationStatusSummary } from "./reservation-status-summary";

/** Customer reservation detail screen that orchestrates feature-level sections. */
export function ReservationDetailScreen() {
  const t = useTranslations("CustomerReservationDetails");
  const params = useParams<{ id: string }>();
  const { reservation, isLoading } = useCustomerReservationState(params.id);
  const cancellation = useCancelCustomerReservation(reservation);

  if (isLoading) {
    return (
      <MobileShell
        title={t("title")}
        backHref="/reservations"
        bottomNav={<BottomNav activePath="/reservations" />}
      >
        <Center py="xl">
          <Loader color="warmCoral" />
        </Center>
      </MobileShell>
    );
  }

  if (!reservation) {
    return (
      <MobileShell
        title={t("title")}
        backHref="/reservations"
        bottomNav={<BottomNav activePath="/reservations" />}
      >
        <Card
          radius="lg"
          p="xl"
          style={{
            border: `1px dashed ${uiColors.borderStrong}`,
            background: uiColors.surfaceAlt,
          }}
        >
          <Stack align="center" gap="sm">
            <Text fw={800} c={uiColors.textPrimary}>
              {t("notFound.title")}
            </Text>
            <Text size="sm" ta="center" c={uiColors.textSecondary}>
              {t("notFound.description")}
            </Text>
            <Button component={Link} href="/reservations" color="warmCoral">
              {t("notFound.back")}
            </Button>
          </Stack>
        </Card>
      </MobileShell>
    );
  }

  const reference = getReservationReference(reservation);
  const { isAlternative, isConfirmed } = getReservationStatusFlags(reservation);
  const checkInCard = <ReservationCheckInCard reservation={reservation} />;

  return (
    <MobileShell
      title={t("title")}
      backHref="/reservations"
      bottomNav={<BottomNav activePath="/reservations" />}
    >
      {/* The proposal card already states that a reply is needed. */}
      {isAlternative && reservation.alternativeProposal ? (
        <CustomerAlternativeProposalCard reservation={reservation} />
      ) : (
        <ReservationStatusSummary reservation={reservation} />
      )}
      {/* A confirmed guest opens this page at the door: QR first. */}
      {isConfirmed ? checkInCard : null}
      <CustomerChangeRequestCard reservation={reservation} />
      <ReservationReferenceCard reference={reference} />
      <ReservationRestaurantCard reservation={reservation} />
      <ReservationInformationCard reservation={reservation} />
      <ReservationCouponCard reservation={reservation} />
      {isConfirmed ? null : checkInCard}
      <ReservationDetailActions
        reservation={reservation}
        onCancel={() => cancellation.mutate()}
        cancelPending={cancellation.isPending}
        cancelError={cancellation.isError}
      />
    </MobileShell>
  );
}

"use client";

import { Alert, Button, Card, Group, Stack, Text } from "@mantine/core";
import { useFormatter, useTranslations } from "next-intl";
import type {
  OwnerCustomerResponse,
  OwnerReservation,
} from "@/features/owner/types";
import { restaurantTimeZone, toRestaurantDate } from "@/lib/date-time";
import { uiColors } from "@/theme";

function useResponseContent(
  response: OwnerCustomerResponse,
  reservation: OwnerReservation,
) {
  const format = useFormatter();
  const t = useTranslations("OwnerReservationDetails.customerResponse");
  const formatDate = (date: string) =>
    format.dateTime(toRestaurantDate(date), {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: restaurantTimeZone,
    });

  if (response.kind === "accepted-alternative") {
    return {
      title: t("acceptedTitle"),
      description: t("acceptedDescription", {
        date: formatDate(reservation.date),
        time: reservation.time,
      }),      background: uiColors.statusSuccessSurface,    };
  }

  if (response.kind === "declined-alternative") {
    const declinedSlot =
      response.proposedDate && response.proposedTime
        ? `${formatDate(response.proposedDate)} · ${response.proposedTime}`
        : t("declinedSlot");

    return {
      title: t("declinedTitle"),
      description: t("declinedDescription", { slot: declinedSlot }),      background: uiColors.statusErrorSurface,    };
  }

  if (response.kind === "requested-another-time") {
    return {
      title: t("requestedTitle"),
      description: t("requestedDescription", {
        date: formatDate(reservation.date),
        time: reservation.time,
      }),      background: uiColors.statusWarningSurface,    };
  }

  if (response.kind === "change-request") {
    return {
      title: t("changeTitle"),
      description: t("changeDescription", {
        date: formatDate(response.requestedDate),
        time: response.requestedTime,
      }),      background: uiColors.statusInfoSurface,    };
  }

  return {
    title: t("waitingTitle"),
    description: t("waitingDescription", {
      date: formatDate(response.proposedDate),
      time: response.proposedTime,
    }),    background: uiColors.statusInfoSurface,  };
}

function OwnerCustomerResponseContent({
  reservation,
  response,
  onAcceptChange,
  onDeclineChange,
  loading,
  error,
}: {
  reservation: OwnerReservation;
  response: OwnerCustomerResponse;
  onAcceptChange?: () => void;
  onDeclineChange?: () => void;
  loading?: boolean;
  error?: boolean;
}) {
  const content = useResponseContent(response, reservation);
  const t = useTranslations("OwnerReservationDetails.customerResponse");
  return (
    <Card
      radius="lg"
      p="md"
      style={{
        background: content.background,
        border: `1px solid ${uiColors.border}`,
      }}
    >
      <Stack gap={3}>
          <Text fw={800} size="sm" c={uiColors.textPrimary}>
            {content.title}
          </Text>
          <Text size="xs" c={uiColors.textSecondary}>
            {content.description}
          </Text>
          {response.kind === "change-request" && response.message ? (
            <Text size="xs" mt={4} c={uiColors.textPrimary}>
              {response.message}
            </Text>
          ) : null}
          {response.kind === "change-request" ? (
            <>
              {error ? <Alert color="red" title={t("changeError")} mt="xs" /> : null}
              <Group grow mt="sm">
                <Button
                  variant="default"
                  disabled={loading}
                  onClick={onDeclineChange}
                >
                  {t("declineChange")}
                </Button>
                <Button loading={loading} onClick={onAcceptChange}>
                  {t("acceptChange")}
                </Button>
              </Group>
            </>
          ) : null}
      </Stack>
    </Card>
  );
}

export function OwnerCustomerResponseCard({
  reservation,
  onAcceptChange,
  onDeclineChange,
  loading,
  error,
}: {
  reservation: OwnerReservation;
  onAcceptChange?: (requestId: string) => void;
  onDeclineChange?: (requestId: string) => void;
  loading?: boolean;
  error?: boolean;
}) {
  const response = reservation.customerResponse;
  if (!response) return null;
  const changeRequest = response.kind === "change-request" ? response : null;

  return (
    <OwnerCustomerResponseContent
      reservation={reservation}
      response={response}
      onAcceptChange={
        changeRequest
          ? () => onAcceptChange?.(changeRequest.requestId)
          : undefined
      }
      onDeclineChange={
        changeRequest
          ? () => onDeclineChange?.(changeRequest.requestId)
          : undefined
      }
      loading={loading}
      error={error}
    />
  );
}

"use client";

import {
  Alert,
  Box,
  Button,
  Card,
  Drawer,
  Group,
  Radio,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconCalendarClock,
  IconCircleX,
  IconPhone,
  IconSend,
} from "@tabler/icons-react";
import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useQueries, useQuery } from "@tanstack/react-query";
import { StatusBadge } from "@/components/ui";
import { getOwnerRestaurantContext } from "@/features/owner/data/owner-restaurant-context";
import { getAlternativeSearchDates } from "@/features/owner/selectors/owner-reservation-selectors";
import { getRestaurantLocalDate } from "@/features/restaurants/domain/live-availability";
import type {
  OwnerRequestResponse,
  OwnerReservation,
} from "@/features/owner/types";
import { getAvailability } from "@/features/reservations/data/availability";
import { restaurantTimeZone, toRestaurantDate } from "@/lib/date-time";
import { uiColors } from "@/theme";

type OwnerReservationResponsePanelProps = {
  reservation: OwnerReservation;
  response: OwnerRequestResponse;
  readOnly?: boolean;
  onDecline?: (reason: string) => Promise<OwnerReservation>;
  onPropose?: (proposal: {
    proposedDate: string;
    proposedTime: string;
    message?: string;
  }) => Promise<OwnerReservation>;
  declinePending?: boolean;
  declineError?: boolean;
  proposePending?: boolean;
  proposeError?: boolean;
};

const unavailableReasons = [
  { value: "Fully booked", key: "fullyBooked" },
  { value: "Cannot accommodate this party size", key: "partySize" },
  { value: "Restaurant is closed", key: "closed" },
  { value: "Other", key: "other" },
] as const;

const mobileDrawerStyles = {
  content: {
    width: "100%",
    maxWidth: 560,
    marginLeft: "auto",
    marginRight: "auto",
    left: "50%",
    transform: "translateX(-50%)",
  },
  header: {
    borderBottom: `1px solid ${uiColors.border}`,
  },
};

/** One choice in a single-choice list; must sit inside a Radio.Group. */
function OptionCard({ value, label }: { value: string; label: string }) {
  return (
    <Radio.Card value={value} radius="md" p="sm">
      <Group gap="xs" wrap="nowrap">
        <Radio.Indicator />
        <Text fw={600} c={uiColors.textPrimary}>
          {label}
        </Text>
      </Group>
    </Radio.Card>
  );
}

export function OwnerReservationResponsePanel({
  reservation,
  response,
  readOnly = false,
  onDecline,
  onPropose,
  declinePending = false,
  declineError = false,
  proposePending = false,
  proposeError = false,
}: OwnerReservationResponsePanelProps) {
  const format = useFormatter();
  const t = useTranslations("OwnerReservationDetails.response");
  const tNav = useTranslations("Navigation");
  const [alternativeOpened, setAlternativeOpened] = useState(false);
  const [unavailableOpened, setUnavailableOpened] = useState(false);
  const [selectedAlternative, setSelectedAlternative] = useState("");
  const [selectedReason, setSelectedReason] = useState("");
  const [message, setMessage] = useState("");
  const restaurantQuery = useQuery({
    queryKey: ["owner-restaurant-context"],
    queryFn: ({ signal }) => getOwnerRestaurantContext(signal),
    retry: false,
  });
  const formatDate = (date: string) =>
    format.dateTime(toRestaurantDate(date), {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: restaurantTimeZone,
    });
  const getReasonLabel = (reason: string) => {
    const option = unavailableReasons.find((item) => item.value === reason);
    return option ? t(`reasons.${option.key}`) : reason;
  };

  const alternativeDates = getAlternativeSearchDates(
    reservation.date,
    getRestaurantLocalDate(),
  );
  const availabilityQueries = useQueries({
    queries: alternativeDates.map((date) => ({
      queryKey: [
        "restaurant-availability",
        restaurantQuery.data?.slug,
        date,
        reservation.partySize,
      ],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getAvailability(
          restaurantQuery.data!.slug,
          date,
          reservation.partySize,
          signal,
        ),
      enabled: alternativeOpened && Boolean(restaurantQuery.data?.slug),
      retry: false,
    })),
  });
  const alternativeSlots = availabilityQueries
    .flatMap((query) =>
      query.data?.slots.map((time) => ({ date: query.data.date, time })) ?? [],
    )
      .filter(
        (slot) =>
          slot.date !== reservation.date || slot.time !== reservation.time,
      )
      .map((slot) => ({
        ...slot,
        id: `${slot.date}|${slot.time}`,
      }));
  const slotsLoading =
    restaurantQuery.isPending ||
    availabilityQueries.some((query) => query.isFetching);
  const openAlternative = () => {
    setSelectedAlternative("");
    setMessage("");
    setAlternativeOpened(true);
  };

  const sendAlternative = async () => {
    const selectedSlot = alternativeSlots.find(
      (slot) => slot.id === selectedAlternative,
    );
    if (!selectedSlot || !onPropose) return;

    try {
      await onPropose({
        proposedDate: selectedSlot.date,
        proposedTime: selectedSlot.time,
        message: message.trim() || undefined,
      });
      setAlternativeOpened(false);
      notifications.show({
        color: "warmCoral",
        title: t("alternativeDrawer.sentTitle"),
        message: t("alternativeDrawer.sentMessage", {
          guest: reservation.guestName,
        }),
      });
    } catch {
      // Keep the drawer open so the owner can retry the same proposal.
    }
  };

  const markUnavailable = async () => {
    if (!selectedReason || !onDecline) return;

    try {
      await onDecline(selectedReason);
      setUnavailableOpened(false);
    } catch {
      // The parent displays the mutation error while this drawer stays open for retry.
    }
  };

  return (
    <>
      <Card
        radius="lg"
        p="md"
        style={{
          background:
            response.kind === "unavailable"
              ? uiColors.statusErrorSurface
              : uiColors.statusInfoSurface,
          border: `1px solid ${response.kind === "unavailable"
            ? uiColors.statusErrorText
            : uiColors.border
            }`,
        }}
      >
        <Stack gap="md">
          <Stack gap={4}>
            <Group justify="space-between" align="center" wrap="nowrap">
              <Text fw={800} c={uiColors.textPrimary}>
                {t("title")}
              </Text>
              {response.kind === "alternative-sent" ? (
                <StatusBadge tone="info">{t("alternativeSent")}</StatusBadge>
              ) : response.kind === "unavailable" ? (
                <StatusBadge tone="error">{t("unable")}</StatusBadge>
              ) : (
                <StatusBadge tone="warning">{t("awaiting")}</StatusBadge>
              )}
            </Group>

            <Text size="sm" c={uiColors.textSecondary}>
              {response.kind === "alternative-sent"
                ? t("waiting", { slot: response.slot })
                : response.kind === "unavailable"
                  ? t("notified", {
                      reason: getReasonLabel(response.reason),
                    })
                  : t("instructions")}
            </Text>
            <Text size="xs" c={uiColors.textMuted}>
              {t("updates")}
            </Text>
          </Stack>

          {/* Read-only (already answered): only Call is useful, so the rest is hidden, not disabled. */}
          {response.kind !== "unavailable" && !readOnly ? (
            <Button
              variant="outline"
              color="warmCoral"
              fullWidth
              leftSection={<IconCalendarClock size={18} />}
              onClick={openAlternative}
            >
              {response.kind === "alternative-sent"
                ? t("changeTime")
                : t("suggestTime")}
            </Button>
          ) : null}

          <Group grow gap="sm">
            <Button
              component="a"
              href={`tel:${reservation.phone ?? ""}`}
              variant="default"
              leftSection={<IconPhone size={17} />}
              disabled={!reservation.phone}
            >
              {t("call")}
            </Button>
            {response.kind !== "unavailable" && !readOnly ? (
              <Button
                variant="light"
                color="red"
                leftSection={<IconCircleX size={17} />}
                disabled={!onDecline || declinePending}
                loading={declinePending}
                onClick={() => setUnavailableOpened(true)}
              >
                {t("noTable")}
              </Button>
            ) : null}
          </Group>
        </Stack>
      </Card>

      <Drawer
        opened={alternativeOpened}
        onClose={() => setAlternativeOpened(false)}
        position="bottom"
        size="80%"
        radius="24px 24px 0 0"
        padding="md"
        title={<Text fw={800}>{t("alternativeDrawer.title")}</Text>}
        closeButtonProps={{ "aria-label": tNav("close") }}
        styles={mobileDrawerStyles}
        classNames={{ content: "hide-scrollbar", body: "hide-scrollbar" }}
      >
        <Stack gap="lg" pb="md">
          <Card
            radius="lg"
            p="md"
            style={{
              background: uiColors.statusInfoSurface,
              border: `1px solid ${uiColors.border}`,
            }}
          >
            <Group gap="sm" wrap="nowrap" align="flex-start">
              <IconCalendarClock
                size={22}
                color={uiColors.brandPrimary}
                style={{ flexShrink: 0 }}
              />
              <Stack gap={3}>
                <Text size="xs" fw={700} c={uiColors.textSecondary}>
                  {t("alternativeDrawer.requestedTime")}
                </Text>
                <Text fw={800} c={uiColors.textPrimary}>
                  {formatDate(reservation.date)} · {reservation.time}
                </Text>
                <Text size="xs" c={uiColors.textSecondary}>
                  {t("alternativeDrawer.description")}
                </Text>
              </Stack>
            </Group>
          </Card>

          <Stack gap="md">
            <Text fw={800}>{t("alternativeDrawer.availableTimes")}</Text>
            {slotsLoading ? (
              <Text size="sm" c={uiColors.textSecondary}>
                {t("alternativeDrawer.loading")}
              </Text>
            ) : null}
            {restaurantQuery.isError ||
            availabilityQueries.some((query) => query.isError) ? (
              <Alert color="red" title={t("alternativeDrawer.loadError")} />
            ) : null}
            {!slotsLoading &&
            !restaurantQuery.isError &&
            !availabilityQueries.some((query) => query.isError) &&
            alternativeSlots.length === 0 ? (
              <Text size="sm" c={uiColors.textSecondary}>
                {t("alternativeDrawer.noSlots")}
              </Text>
            ) : null}
            <Radio.Group
              value={selectedAlternative}
              onChange={setSelectedAlternative}
              aria-label={t("alternativeDrawer.availableTimes")}
            >
              <Stack gap="md">
                {alternativeDates.map((date) => {
                  const slots = alternativeSlots.filter((slot) => slot.date === date);
                  if (slots.length === 0) return null;

                  return (
                    <Stack key={date} gap="xs">
                      <Text size="sm" fw={700} c={uiColors.textSecondary}>
                        {formatDate(date)}
                      </Text>
                      <SimpleGrid cols={3} spacing="xs">
                        {slots.map((slot) => (
                          <OptionCard key={slot.id} value={slot.id} label={slot.time} />
                        ))}
                      </SimpleGrid>
                    </Stack>
                  );
                })}
              </Stack>
            </Radio.Group>
          </Stack>

          <Box
            style={{
              position: "sticky",
              bottom: -16,
              zIndex: 2,
              marginInline: -16,
              padding: 16,
              background: uiColors.surfaceOverlay,
              borderTop: `1px solid ${uiColors.border}`,
              boxShadow: `0 -12px 28px ${uiColors.shadowSoft}`,
            }}
          >
            <Stack gap="sm">
              <Textarea
                label={t("alternativeDrawer.message")}
                placeholder={t("alternativeDrawer.placeholder")}
                value={message}
                onChange={(event) => setMessage(event.currentTarget.value)}
                autosize
                minRows={2}
                maxRows={4}
              />

              {proposeError ? (
                <Alert color="red" title={t("alternativeDrawer.sendError")} />
              ) : null}

              <Button
                fullWidth
                size="md"
                leftSection={<IconSend size={18} />}
                disabled={!selectedAlternative || !onPropose}
                loading={proposePending}
                onClick={() => void sendAlternative()}
              >
                {t("alternativeDrawer.send")}
              </Button>
            </Stack>
          </Box>
        </Stack>
      </Drawer>

      <Drawer
        opened={unavailableOpened}
        onClose={() => setUnavailableOpened(false)}
        position="bottom"
        size="62%"
        radius="24px 24px 0 0"
        padding="md"
        title={<Text fw={800}>{t("unavailableDrawer.title")}</Text>}
        closeButtonProps={{ "aria-label": tNav("close") }}
        styles={mobileDrawerStyles}
        classNames={{ content: "hide-scrollbar", body: "hide-scrollbar" }}
      >
        <Stack gap="lg" pb="md">
          <Text size="sm" c={uiColors.textSecondary}>
            {t("unavailableDrawer.description")}
          </Text>

          <Radio.Group
            value={selectedReason}
            onChange={setSelectedReason}
            aria-label={t("unavailableDrawer.title")}
          >
            <Stack gap="sm">
              {unavailableReasons.map((reason) => (
                <OptionCard
                  key={reason.value}
                  value={reason.value}
                  label={t(`reasons.${reason.key}`)}
                />
              ))}
            </Stack>
          </Radio.Group>

          {declineError ? (
            <Alert color="red" title={t("unavailableDrawer.declineError")} role="alert">
              {t("unavailableDrawer.declineErrorHint")}
            </Alert>
          ) : null}

          <Button
            fullWidth
            size="md"
            color="red"
            disabled={!selectedReason || !onDecline}
            loading={declinePending}
            onClick={() => void markUnavailable()}
          >
            {t("unavailableDrawer.notify")}
          </Button>
        </Stack>
      </Drawer>
    </>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ActionIcon,
  Alert,
  Button,
  Card,
  Group,
  Menu,
  Modal,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { useFormatter, useTranslations } from "next-intl";
import {
  IconCheck,
  IconDots,
  IconPhone,
  IconUserCheck,
  IconUserX,
  IconX,
} from "@tabler/icons-react";
import { OwnerReservationCouponCard } from "@/features/coupons/components/owner-reservation-coupon-card";
import { OwnerShell } from "@/features/owner/shared";
import {
  useOwnerReservation,
  useOwnerReservationActions,
} from "@/features/owner/hooks/use-owner-reservations";
import type {
  OwnerRequestResponse,
  OwnerReservation,
} from "@/features/owner/types";
import { restaurantTimeZone, toRestaurantDate } from "@/lib/date-time";
import { uiColors } from "@/theme";
import { OwnerCustomerResponseCard } from "./owner-customer-response-card";
import { OwnerReservationSummaryCard } from "./owner-reservation-summary-card";
import {
  OwnerReservationResponsePanel,
} from "./owner-reservation-response-panel";
import { OwnerPreOrderCard } from "./owner-pre-order-card";
import { OwnerServiceNotesCard } from "./owner-service-notes-card";
import {
  LARGE_PARTY_THRESHOLD,
  ReservationStatus,
  VisitStatus,
} from "@/features/reservations/types";

/** One labelled fact; a large party is highlighted so staff plan the table. */
function ReservationInfoRow({
  label,
  value,
  emphasized = false,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <Stack
      gap={0}
      px={emphasized ? "sm" : 0}
      py={emphasized ? "xs" : 0}
      style={{
        borderRadius: 12,
        background: emphasized ? uiColors.statusWarningSurface : undefined,
        border: emphasized ? `1px solid ${uiColors.statusWarningBorder}` : undefined,
      }}
    >
      <Text size="xs" c={uiColors.textSecondary}>
        {label}
      </Text>
      <Text
        size={emphasized ? "md" : "sm"}
        fw={emphasized ? 800 : 600}
        c={emphasized ? uiColors.statusWarningText : uiColors.textPrimary}
      >
        {value}
      </Text>
    </Stack>
  );
}

function getPersistedResponse(
  reservation: OwnerReservation | undefined,
  formatDate: (date: string) => string,
): OwnerRequestResponse {
  const customerResponse = reservation?.customerResponse;

  if (customerResponse?.kind === "awaiting-customer") {
    return {
      kind: "alternative-sent",
      slot: `${formatDate(customerResponse.proposedDate)} · ${customerResponse.proposedTime}`,
    };
  }

  return { kind: "pending" };
}

export function OwnerReservationDetailScreen() {
  const format = useFormatter();
  const t = useTranslations("OwnerReservationDetails");
  const params = useParams<{ id: string }>();
  const { reservation, isPending } = useOwnerReservation(params.id);
  const actions = useOwnerReservationActions(params.id);
  const [cancelOpened, setCancelOpened] = useState(false);
  const [noShowOpened, setNoShowOpened] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const formatDate = (date: string) =>
    format.dateTime(toRestaurantDate(date), {
      weekday: "long",
      month: "short",
      day: "numeric",
      timeZone: restaurantTimeZone,
    });

  if (isPending) {
    return (
      <OwnerShell title={t("title")} backHref="/owner">
        <Card p="xl">
          <Text fw={700}>{t("loading")}</Text>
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

  const isExpected = reservation.visitStatus === VisitStatus.Expected;
  const isNoShow = reservation.visitStatus === VisitStatus.NoShow;
  const hasArrived = [
    VisitStatus.Arrived,
    VisitStatus.Seated,
    VisitStatus.Completed,
  ].includes(reservation.visitStatus);
  const isLargeParty = reservation.partySize > LARGE_PARTY_THRESHOLD;
  const displayStatus = reservation.reservationStatus;
  const canCancel =
    displayStatus === ReservationStatus.Confirmed && isExpected;
  const canMarkNoShow = canCancel;
  const persistedResponse = getPersistedResponse(reservation, formatDate);
  const response =
    persistedResponse.kind === "alternative-sent"
      ? persistedResponse
      : (reservation.requestResponse ?? persistedResponse);
  const canRespond =
    displayStatus === ReservationStatus.Pending ||
    displayStatus === ReservationStatus.AlternativeProposed ||
    reservation.requestResponse?.kind === "unavailable" ||
    (displayStatus === ReservationStatus.Declined &&
      reservation.customerResponse?.kind === "declined-alternative");

  const cancelReservation = async () => {
    const reason = cancelReason.trim();
    if (!reason) return;

    try {
      await actions.cancel(reason);
      setCancelOpened(false);
      setCancelReason("");
    } catch {
      // The modal keeps the reason so the owner can retry.
    }
  };

  const markNoShow = async () => {
    try {
      await actions.markNoShow();
      setNoShowOpened(false);
    } catch {
      // Keep the modal open so the owner can review the error and retry.
    }
  };

  const footerAction =
    displayStatus === ReservationStatus.Confirmed && !isNoShow ? (
    <Button
      component={Link}
      href={
        hasArrived
          ? `/owner/reservations/${reservation.id}/arrival`
          : `/owner/check-in?reservation=${reservation.id}`
      }
      fullWidth
      size="md"
      radius="md"
      leftSection={<IconUserCheck size={19} />}
    >
      {hasArrived
        ? t("footer.viewArrival", { guest: reservation.guestName })
        : t("footer.checkIn", { guest: reservation.guestName })}
    </Button>
  ) : displayStatus === ReservationStatus.Pending ||
    displayStatus === ReservationStatus.AlternativeProposed ? (
      <Button
        fullWidth
        size="md"
        radius="md"
        leftSection={
          response.kind === "pending" ? <IconCheck size={19} /> : undefined
        }
        disabled={displayStatus !== ReservationStatus.Pending}
        loading={actions.isPending}
        onClick={actions.confirm}
      >
        {response.kind === "alternative-sent"
          ? t("footer.waiting")
          : response.kind === "unavailable"
            ? t("footer.closed")
            : t("footer.confirm")}
      </Button>
    ) : null;

  return (
    <OwnerShell
      title={t("title")}
      eyebrow={t("eyebrow")}
      backHref="/owner"
      headerAction={
        <Menu position="bottom-end" shadow="md" width={190}>
          <Menu.Target>
            <ActionIcon
              variant="light"
              color="gray"
              radius="xl"
              size={40}
              aria-label={t("menu.aria")}
            >
              <IconDots size={21} />
            </ActionIcon>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Label>{t("menu.label")}</Menu.Label>
            <Menu.Item
              component="a"
              href={`tel:${reservation.phone ?? ""}`}
              leftSection={<IconPhone size={16} />}
              disabled={!reservation.phone}
            >
              {t("menu.contact")}
            </Menu.Item>
            {canMarkNoShow ? (
              <Menu.Item
                color="orange"
                leftSection={<IconUserX size={16} />}
                disabled={actions.isPending}
                onClick={() => {
                  actions.reset();
                  setNoShowOpened(true);
                }}
              >
                {t("menu.noShow")}
              </Menu.Item>
            ) : null}
            <Menu.Item
              color="red"
              leftSection={<IconX size={16} />}
              disabled={!canCancel || actions.isPending}
              onClick={() => {
                actions.reset();
                setCancelOpened(true);
              }}
            >
              {t("menu.cancel")}
            </Menu.Item>
          </Menu.Dropdown>
        </Menu>
      }
      footerAction={footerAction}
    >
      <Stack gap="md">
        {actions.isError ? (
          <Alert color="red" title={t("updateErrorTitle")} role="alert">
            {t("updateErrorDescription")}
          </Alert>
        ) : null}

        <OwnerReservationSummaryCard
          reservation={reservation}
          status={isExpected ? displayStatus : reservation.visitStatus}
        />

        <OwnerCustomerResponseCard
          reservation={reservation}
          onAcceptChange={(requestId) => void actions.acceptChange(requestId)}
          onDeclineChange={(requestId) => void actions.declineChange(requestId)}
          loading={actions.isPending}
          error={actions.isError}
        />

        <Card
          radius="lg"
          p="md"
          style={{
            background: uiColors.surface,
            border: `1px solid ${uiColors.border}`,
          }}
        >
          <Stack gap="sm">
            <Text fw={800} size="sm" c={uiColors.textPrimary}>
              {t("information.title")}
            </Text>
            <ReservationInfoRow
              label={t("information.date")}
              value={formatDate(reservation.date)}
            />
            <ReservationInfoRow
              label={
                isLargeParty
                  ? t("information.largeParty")
                  : t("information.guests")
              }
              value={t("information.guestCount", {
                count: reservation.partySize,
              })}
              emphasized={isLargeParty}
            />
            <ReservationInfoRow
              label={t("information.table")}
              value={
                reservation.table === "Not assigned"
                  ? t("information.notAssigned")
                  : reservation.table
              }
            />
            <ReservationInfoRow
              label={t("information.preOrder")}
              value={
                reservation.preOrderName ??
                (reservation.menuPreOrder
                  ? t("information.seePreOrder")
                  : t("information.noPreOrder"))
              }
            />
          </Stack>
        </Card>

        {reservation.menuPreOrder ? (
          <OwnerPreOrderCard
            preOrder={reservation.menuPreOrder}
            onAccept={actions.acceptPreOrder}
            onDecline={actions.declinePreOrder}
            pending={actions.isPending}
            error={actions.isError}
          />
        ) : null}

        {reservation.coupon ? (
          <OwnerReservationCouponCard
            reservationId={reservation.id}
            coupon={reservation.coupon}
            arrived={displayStatus === ReservationStatus.Confirmed && hasArrived}
          />
        ) : null}

        <OwnerServiceNotesCard note={reservation.note} />

        {canRespond ? (
          <OwnerReservationResponsePanel
            reservation={reservation}
            response={response}
            readOnly={displayStatus !== ReservationStatus.Pending}
            onPropose={
              displayStatus === ReservationStatus.Pending
                ? actions.propose
                : undefined
            }
            onDecline={
              displayStatus === ReservationStatus.Pending
                ? actions.decline
                : undefined
            }
            declinePending={actions.isPending}
            declineError={actions.isError}
            proposePending={actions.isPending}
            proposeError={actions.isError}
          />
        ) : null}

        {displayStatus === ReservationStatus.Confirmed ? (
          <Card
            radius="lg"
            p="md"
            style={{
              background: uiColors.statusSuccessSurface,
              border: `1px solid ${uiColors.border}`,
            }}
          >
            <Stack gap={2}>
              <Text fw={750} size="sm" c={uiColors.statusSuccessText}>
                {t("confirmation.title")}
              </Text>
              <Text size="xs" c={uiColors.textSecondary}>
                {t("confirmation.description")}
              </Text>
            </Stack>

            {/* The in-app "notify" button was never enabled; calling is the real action. */}
            <Button
              component="a"
              href={`tel:${reservation.phone ?? ""}`}
              variant="default"
              mt="md"
              leftSection={<IconPhone size={17} />}
              disabled={!reservation.phone}
            >
              {t("confirmation.call")}
            </Button>
          </Card>
        ) : null}
      </Stack>

      <Modal
        opened={noShowOpened}
        onClose={() => setNoShowOpened(false)}
        title={t("noShow.title", { guest: reservation.guestName })}
        centered
      >
        <Stack gap="md">
          <Text size="sm" c={uiColors.textSecondary}>
            {t("noShow.description")}
          </Text>
          {actions.isError ? (
            <Alert color="red" title={t("noShow.error")} role="alert" />
          ) : null}
          <Group justify="flex-end">
            <Button
              variant="default"
              disabled={actions.isPending}
              onClick={() => setNoShowOpened(false)}
            >
              {t("noShow.keep")}
            </Button>
            <Button
              color="orange"
              loading={actions.isPending}
              onClick={markNoShow}
            >
              {t("noShow.confirm")}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={cancelOpened}
        onClose={() => setCancelOpened(false)}
        title={t("cancel.title")}
        centered
      >
        <Stack gap="md">
          <Text size="sm" c={uiColors.textSecondary}>
            {t("cancel.description")}
          </Text>
          <Textarea
            label={t("cancel.reason")}
            placeholder={t("cancel.placeholder")}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.currentTarget.value)}
            maxLength={500}
            minRows={3}
            autosize
            required
          />
          {actions.isError ? (
            <Alert color="red" title={t("cancel.error")} role="alert" />
          ) : null}
          <Group justify="flex-end">
            <Button
              variant="default"
              disabled={actions.isPending}
              onClick={() => setCancelOpened(false)}
            >
              {t("cancel.keep")}
            </Button>
            <Button
              color="red"
              loading={actions.isPending}
              disabled={!cancelReason.trim()}
              onClick={cancelReservation}
            >
              {t("cancel.confirm")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </OwnerShell>
  );
}

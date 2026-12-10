"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Alert, Button, Card, Group, Loader, Modal, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconDeviceTablet } from "@tabler/icons-react";
import { StatusBadge } from "@/components/ui";
import { OwnerShell } from "@/features/owner/shared";
import { uiColors } from "@/theme";
import type { WaitlistStaffAction, WaitlistStaffEntryRecord } from "../data/contract";
import { waitlistErrorCode } from "../data/waitlist-api";
import { staffActions } from "../domain/waitlist";
import { useStaffWaitlist, useStaffWaitlistAction } from "../hooks/use-waitlist";

const statusTone = {
  WAITING: "warning",
  CALLED: "success",
  SEATED: "neutral",
  CANCELLED: "neutral",
  NO_SHOW: "neutral",
} as const;

const actionErrorKeys = {
  WAITLIST_MAX_CALLS_REACHED: "maxCallsReached",
  WAITLIST_INVALID_TRANSITION: "changedElsewhere",
  WAITLIST_NOT_FOUND: "changedElsewhere",
} as const;

/** /owner/waitlist: today's queue at the counter (OWNER and STAFF). */
export function StaffWaitlistScreen() {
  const t = useTranslations("Waitlist.staff");
  const queue = useStaffWaitlist();
  const action = useStaffWaitlistAction();
  const [cancelling, setCancelling] = useState<WaitlistStaffEntryRecord | null>(null);

  const run = (entry: WaitlistStaffEntryRecord, kind: WaitlistStaffAction) =>
    action.mutate(
      { id: entry.id, action: kind },
      {
        onSuccess: () => setCancelling(null),
        onError: (error) => {
          const code = waitlistErrorCode(error);
          const key = code && code in actionErrorKeys ? actionErrorKeys[code as keyof typeof actionErrorKeys] : "actionError";
          notifications.show({ color: "red", message: t(key) });
        },
      },
    );

  const entries = queue.data?.entries ?? [];
  const active = entries.filter((entry) => entry.status === "WAITING" || entry.status === "CALLED");
  const closed = entries.filter((entry) => !active.includes(entry));

  return (
    <OwnerShell title={t("title")} eyebrow={queue.data ? t("eyebrow", { waiting: active.length }) : undefined}>
      <Stack gap="md">
        {queue.isPending ? (
          <Group justify="center" py="xl"><Loader color="warmCoral" /></Group>
        ) : queue.isError ? (
          <Alert color="red">{t("loadError")}</Alert>
        ) : (
          <>
            {!queue.data.enabled ? <Alert color="gray" title={t("disabledTitle")}>{t("disabledDescription")}</Alert> : null}
            <Button component={Link} href="/venue/waitlist" variant="light" color="warmCoral" leftSection={<IconDeviceTablet size={18} />}>
              {t("openTablet")}
            </Button>

            {active.length ? (
              active.map((entry) => (
                <EntryCard key={entry.id} entry={entry} maxCalls={queue.data.maxCalls} now={queue.dataUpdatedAt}>
                  <Group gap="xs">
                    {staffActions(entry.status, entry.callCount, queue.data.maxCalls).map((kind) => (
                      <Button
                        key={kind}
                        size="sm"
                        color={kind === "cancel" || kind === "no-show" ? "gray" : "warmCoral"}
                        variant={kind === "call" ? "filled" : kind === "seat" ? "light" : "subtle"}
                        disabled={action.isPending}
                        loading={action.isPending && action.variables?.id === entry.id && action.variables.action === kind}
                        onClick={() => (kind === "cancel" ? setCancelling(entry) : run(entry, kind))}
                      >
                        {kind === "call" && entry.callCount > 0 ? t("actions.callAgain") : t(`actions.${kind}`)}
                      </Button>
                    ))}
                  </Group>
                </EntryCard>
              ))
            ) : (
              <Text ta="center" c={uiColors.textSecondary} py="lg">{t("empty")}</Text>
            )}

            {closed.length ? (
              <>
                <Title order={4}>{t("closedTitle")}</Title>
                {closed.map((entry) => <EntryCard key={entry.id} entry={entry} maxCalls={queue.data.maxCalls} now={queue.dataUpdatedAt} />)}
              </>
            ) : null}
          </>
        )}
      </Stack>

      <Modal opened={cancelling !== null} onClose={() => setCancelling(null)} title={t("cancelTitle")} centered radius="lg" size="sm">
        <Stack gap="md">
          <Text size="sm">{t("cancelDescription", { number: cancelling?.queueNumber ?? "" })}</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setCancelling(null)}>{t("keep")}</Button>
            <Button color="red" loading={action.isPending} onClick={() => cancelling && run(cancelling, "cancel")}>
              {t("actions.cancel")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </OwnerShell>
  );
}

function EntryCard({
  entry,
  maxCalls,
  now,
  children,
}: {
  entry: WaitlistStaffEntryRecord;
  maxCalls: number;
  /** when the queue was fetched; polling keeps it fresh */
  now: number;
  children?: ReactNode;
}) {
  const t = useTranslations("Waitlist.staff");
  const waited = Math.max(0, Math.round((now - Date.parse(entry.createdAt)) / 60_000));
  const who = [entry.customerName, entry.customerPhone].filter(Boolean).join(" · ");
  const active = entry.status === "WAITING" || entry.status === "CALLED";
  // The badge already shows a closed status; only add what it does not say.
  const detail = [
    active ? t("waited", { minutes: waited }) : entry.cancelReason,
    entry.callCount > 0 ? t("calls", { count: entry.callCount, max: maxCalls }) : null,
  ].filter(Boolean).join(" · ");

  return (
    <Card radius="lg" p="md" style={{ background: uiColors.surface, border: `1px solid ${uiColors.border}` }}>
      <Stack gap="xs">
        <Group justify="space-between" wrap="nowrap" align="flex-start">
          <Stack gap={0}>
            <Title order={3}>{entry.queueNumber}</Title>
            <Text size="sm" fw={700}>{t("guests", { count: entry.partySize })}</Text>
          </Stack>
          <StatusBadge tone={statusTone[entry.status]}>{t(`status.${entry.status}`)}</StatusBadge>
        </Group>
        {who ? <Text size="sm">{who}</Text> : null}
        {detail ? <Text size="xs" c={uiColors.textSecondary}>{detail}</Text> : null}
        {entry.reservationId ? (
          <Button component={Link} href={`/owner/reservations/${entry.reservationId}`} variant="light" size="compact-sm" w="fit-content">
            {t("viewReservation")}
          </Button>
        ) : null}
        {children}
      </Stack>
    </Card>
  );
}

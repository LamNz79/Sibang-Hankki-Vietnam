"use client";

import { useState } from "react";
import { Alert, Button, Card, Group, Modal, Stack, Text, Textarea } from "@mantine/core";
import { IconCheck, IconX } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { PreOrderSummary } from "@/features/reservations/components/pre-order-summary";
import type { ReservationPreOrder } from "@/features/reservations/types";
import { uiColors } from "@/theme";

type OwnerPreOrderCardProps = {
  preOrder: ReservationPreOrder;
  onAccept: () => Promise<unknown>;
  onDecline: (reason: string) => Promise<unknown>;
  pending: boolean;
  error: boolean;
};

/** Pre-ordered dishes with whole-order accept/decline for staff (V1: no per-item edits). */
export function OwnerPreOrderCard({ preOrder, onAccept, onDecline, pending, error }: OwnerPreOrderCardProps) {
  const t = useTranslations("OwnerReservationDetails.preOrder");
  const [declineOpened, setDeclineOpened] = useState(false);
  const [reason, setReason] = useState("");
  const canDecide = preOrder.status === "SUBMITTED";

  const decline = async () => {
    const trimmed = reason.trim();
    if (!trimmed) return;
    try {
      await onDecline(trimmed);
      setDeclineOpened(false);
      setReason("");
    } catch {
      // Keep the reason so staff can retry.
    }
  };

  return (
    <Card radius="lg" p="md" style={{ background: uiColors.surface, border: `1px solid ${uiColors.border}` }}>
      <Stack gap="sm">
        <Text fw={800} size="sm" c={uiColors.textPrimary}>
          {t("title")}
        </Text>
        <PreOrderSummary preOrder={preOrder} />
        {canDecide ? (
          <>
            <Text size="xs" c={uiColors.textSecondary}>{t("decisionHint")}</Text>
            <Group grow gap="sm">
              <Button
                variant="light"
                color="red"
                leftSection={<IconX size={17} />}
                disabled={pending}
                onClick={() => setDeclineOpened(true)}
              >
                {t("decline")}
              </Button>
              <Button
                color="teal"
                leftSection={<IconCheck size={17} />}
                loading={pending}
                onClick={() => void onAccept().catch(() => undefined)}
              >
                {t("accept")}
              </Button>
            </Group>
          </>
        ) : null}
      </Stack>

      <Modal opened={declineOpened} onClose={() => setDeclineOpened(false)} title={t("declineTitle")} centered>
        <Stack gap="md">
          <Text size="sm" c={uiColors.textSecondary}>{t("declineDescription")}</Text>
          <Textarea
            label={t("reason")}
            value={reason}
            onChange={(event) => setReason(event.currentTarget.value)}
            maxLength={500}
            minRows={3}
            autosize
            required
          />
          {error ? <Alert color="red" title={t("error")} role="alert" /> : null}
          <Group justify="flex-end">
            <Button variant="default" disabled={pending} onClick={() => setDeclineOpened(false)}>
              {t("keep")}
            </Button>
            <Button color="red" loading={pending} disabled={!reason.trim()} onClick={decline}>
              {t("confirmDecline")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Card>
  );
}

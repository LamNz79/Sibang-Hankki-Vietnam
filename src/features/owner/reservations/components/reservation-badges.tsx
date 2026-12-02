"use client";

import { Group } from "@mantine/core";
import { useTranslations } from "next-intl";
import { StatusBadge } from "@/components/ui";
import type { GuestTier } from "@/features/owner/types";
import {
  ReservationStatus,
  VisitStatus,
  type ReservationDisplayStatus,
} from "@/features/reservations/types";

function getStatusTone(status: ReservationDisplayStatus) {
  if (
    status === ReservationStatus.Pending ||
    status === ReservationStatus.AlternativeProposed
  ) {
    return "warning" as const;
  }

  if (
    status === ReservationStatus.Declined ||
    status === ReservationStatus.Expired ||
    status === ReservationStatus.Cancelled ||
    status === VisitStatus.NoShow
  ) {
    return "error" as const;
  }
  return "success" as const;
}

export function ReservationStatusBadge({
  status,
}: {
  status: ReservationDisplayStatus;
}) {
  const t = useTranslations("OwnerReservationDetails.badges");

  return (
    <StatusBadge tone={getStatusTone(status)}>
      {t(status)}
    </StatusBadge>
  );
}

export function GuestContextBadges({
  tier,
  preOrder,
  preOrderPending = false,
}: {
  tier?: GuestTier;
  preOrder?: boolean;
  /** A submitted menu pre-order waiting for the owner's decision. */
  preOrderPending?: boolean;
}) {
  const t = useTranslations("OwnerReservationDetails.badges");

  if (!tier && !preOrder && !preOrderPending) return null;

  return (
    <Group gap={6}>
      {tier ? (
        <StatusBadge tone={tier === "vip" ? "brand" : "neutral"}>
          {t(tier)}
        </StatusBadge>
      ) : null}

      {preOrderPending ? (
        <StatusBadge tone="warning">
          {t("preOrderPending")}
        </StatusBadge>
      ) : preOrder ? (
        <StatusBadge tone="info">
          {t("preOrder")}
        </StatusBadge>
      ) : null}
    </Group>
  );
}

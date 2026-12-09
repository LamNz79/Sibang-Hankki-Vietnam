"use client";

import Link from "next/link";
import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconTicket } from "@tabler/icons-react";
import type { CustomerReservation } from "@/features/reservations/types";
import { ReservationStatus, VisitStatus } from "@/features/reservations/types";
import { uiColors } from "@/theme";
import { mapDiscount } from "../data/coupon-records";
import { useDetachCoupon } from "../hooks/use-coupons";
import { useCouponFormat } from "./coupon-format";

/** The coupon on an account reservation: pick, change or remove it while the visit is upcoming. */
export function ReservationCouponCard({ reservation }: { reservation: CustomerReservation }) {
  const f = useCouponFormat();
  const { t } = f;
  const detach = useDetachCoupon(reservation.id);
  const coupon = reservation.coupon;
  // Mirrors the server's "upcoming" rule for attach/detach.
  const upcoming =
    [ReservationStatus.Pending, ReservationStatus.AlternativeProposed, ReservationStatus.Confirmed].includes(
      reservation.status,
    ) &&
    (!reservation.visitStatus || reservation.visitStatus === VisitStatus.Expected);
  const editable = upcoming && coupon?.status !== "CONFIRMED";
  if (!reservation.accountLinked || (!coupon && !upcoming)) return null;

  const applyHref = `/my/coupons/apply?reservation=${reservation.id}`;

  return (
    <Card radius="lg" p="md" style={{ border: `1px solid ${uiColors.border}`, background: uiColors.surface }}>
      <Stack gap="xs">
        <Group gap={8}>
          <IconTicket size={18} color={uiColors.brandPrimary} aria-hidden />
          <Text fw={800} size="sm">{t("reservation.title")}</Text>
        </Group>
        {coupon ? (
          <>
            <Text fw={700}>{coupon.title}</Text>
            <Text size="sm">{f.discount(mapDiscount(coupon))}</Text>
            <Text size="xs" c={uiColors.textSecondary}>
              {coupon.status === "CONFIRMED" && coupon.discountAmount !== null && coupon.billAmount !== null
                ? t("reservation.confirmed", { discount: f.money(coupon.discountAmount), bill: f.money(coupon.billAmount) })
                : t("reservation.applied")}
            </Text>
          </>
        ) : (
          <Text size="sm" c={uiColors.textSecondary}>{t("reservation.empty")}</Text>
        )}
        {editable ? (
          <Group grow gap="sm">
            {coupon ? (
              <Button
                variant="default"
                loading={detach.isPending}
                onClick={() =>
                  detach.mutate(undefined, {
                    onError: () => notifications.show({ color: "red", message: t("reservation.removeError") }),
                  })
                }
              >
                {t("reservation.remove")}
              </Button>
            ) : null}
            <Button component={Link} href={applyHref} variant="light" color="warmCoral">
              {coupon ? t("reservation.change") : t("reservation.use")}
            </Button>
          </Group>
        ) : null}
      </Stack>
    </Card>
  );
}

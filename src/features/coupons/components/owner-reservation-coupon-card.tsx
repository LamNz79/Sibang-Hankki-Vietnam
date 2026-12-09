"use client";

import { useState } from "react";
import { Alert, Button, Card, Group, Modal, NumberInput, Stack, Text, Textarea } from "@mantine/core";
import { IconCheck, IconTicket, IconX } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { uiColors } from "@/theme";
import type { ReservationCouponRecord } from "../data/contract";
import { couponErrorCode } from "../data/coupon-api";
import { mapDiscount } from "../data/coupon-records";
import { couponDiscountAmount } from "../domain/coupons";
import { useOwnerReservationCoupon } from "../hooks/use-coupons";
import { useCouponFormat } from "./coupon-format";

const confirmErrorKeys: Partial<Record<string, string>> = {
  COUPON_MIN_SPEND: "minSpend",
  COUPON_BUDGET_EXCEEDED: "budget",
  COUPON_EXPIRED: "expired",
  COUPON_RESERVATION_STATE: "reservationState",
  COUPON_ALREADY_USED: "alreadyUsed",
};

/** The guest's coupon on a reservation; staff confirm it with the bill amount once the guest has arrived. */
export function OwnerReservationCouponCard({
  reservationId,
  coupon,
  arrived,
}: {
  reservationId: string;
  coupon: ReservationCouponRecord;
  arrived: boolean;
}) {
  const f = useCouponFormat();
  const t = useTranslations("Coupons.staff");
  const { confirm, reject } = useOwnerReservationCoupon(reservationId);
  const [bill, setBill] = useState<number | "">("");
  const [rejectOpened, setRejectOpened] = useState(false);
  const [reason, setReason] = useState("");
  const discount = mapDiscount(coupon);
  const billValid = typeof bill === "number" && bill > 0 && Number.isInteger(bill);
  const belowMin = billValid && coupon.minSpend !== null && bill < coupon.minSpend;
  const errorKey = confirm.isError ? confirmErrorKeys[couponErrorCode(confirm.error) ?? ""] ?? "generic" : null;

  const submitReject = async () => {
    const trimmed = reason.trim();
    if (!trimmed) return;
    try {
      await reject.mutateAsync(trimmed);
      setRejectOpened(false);
      setReason("");
    } catch {
      // Keep the reason so staff can retry.
    }
  };

  return (
    <Card radius="lg" p="md" style={{ background: uiColors.surface, border: `1px solid ${uiColors.border}` }}>
      <Stack gap="sm">
        <Group gap={8}>
          <IconTicket size={18} color={uiColors.brandPrimary} aria-hidden />
          <Text fw={800} size="sm" c={uiColors.textPrimary}>{t("title")}</Text>
        </Group>
        <Stack gap={2}>
          <Text fw={700}>{coupon.title}</Text>
          <Text size="sm">
            {[f.discount(discount), ...f.conditions(discount, coupon.minSpend)].join(" · ")}
          </Text>
          <Text size="xs" c={uiColors.textSecondary}>
            {coupon.fundedBy === "PLATFORM" ? t("platformFunded") : t("restaurantFunded")}
          </Text>
        </Stack>

        {coupon.status === "CONFIRMED" ? (
          <Alert color="teal" icon={<IconCheck size={18} />}>
            {t("confirmed", { discount: f.money(coupon.discountAmount ?? 0), bill: f.money(coupon.billAmount ?? 0) })}
          </Alert>
        ) : !arrived ? (
          <Text size="xs" c={uiColors.textSecondary}>{t("afterCheckIn")}</Text>
        ) : (
          <>
            <NumberInput
              label={t("billLabel")}
              description={t("billHint")}
              value={bill}
              onChange={(value) => setBill(typeof value === "number" ? value : "")}
              min={1}
              allowDecimal={false}
              allowNegative={false}
              thousandSeparator="."
              decimalSeparator=","
              suffix=" ₫"
              error={belowMin ? t("belowMin", { amount: f.money(coupon.minSpend ?? 0) }) : undefined}
            />
            {billValid && !belowMin ? (
              <Group justify="space-between">
                <Text size="sm">{t("discountPreview")}</Text>
                <Text size="sm" fw={800} c={uiColors.brandPrimary}>- {f.money(couponDiscountAmount(discount, bill))}</Text>
              </Group>
            ) : null}
            {errorKey ? <Alert color="red" role="alert">{t(`error.${errorKey}`)}</Alert> : null}
            <Group grow gap="sm">
              <Button
                variant="light"
                color="red"
                leftSection={<IconX size={17} />}
                disabled={confirm.isPending}
                onClick={() => {
                  reject.reset();
                  setRejectOpened(true);
                }}
              >
                {t("reject")}
              </Button>
              <Button
                color="teal"
                leftSection={<IconCheck size={17} />}
                disabled={!billValid || belowMin}
                loading={confirm.isPending}
                onClick={() => billValid && confirm.mutate(bill)}
              >
                {t("confirm")}
              </Button>
            </Group>
          </>
        )}
      </Stack>

      <Modal opened={rejectOpened} onClose={() => setRejectOpened(false)} title={t("rejectTitle")} centered>
        <Stack gap="md">
          <Text size="sm" c={uiColors.textSecondary}>{t("rejectDescription")}</Text>
          <Textarea
            label={t("rejectReason")}
            value={reason}
            onChange={(event) => setReason(event.currentTarget.value)}
            maxLength={500}
            minRows={3}
            autosize
            required
          />
          {reject.isError ? <Alert color="red" role="alert">{t("error.generic")}</Alert> : null}
          <Group justify="flex-end">
            <Button variant="default" disabled={reject.isPending} onClick={() => setRejectOpened(false)}>
              {t("rejectKeep")}
            </Button>
            <Button color="red" loading={reject.isPending} disabled={!reason.trim()} onClick={submitReject}>
              {t("rejectConfirm")}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Card>
  );
}

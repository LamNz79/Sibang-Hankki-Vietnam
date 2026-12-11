"use client";

import Link from "next/link";
import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconTicket } from "@tabler/icons-react";
import { uiColors } from "@/theme";
import type { PublicCouponRecord } from "../data/contract";
import { couponErrorCode } from "../data/coupon-api";
import { mapDiscount } from "../data/coupon-records";
import { useClaimCoupon, useRestaurantCoupons } from "../hooks/use-coupons";
import { useCouponFormat } from "./coupon-format";

const claimErrorKeys: Partial<Record<string, string>> = {
  COUPON_SOLD_OUT: "soldOut",
  COUPON_ALREADY_CLAIMED: "alreadyClaimed",
  COUPON_EXPIRED: "expired",
  COUPON_NOT_AVAILABLE: "notStarted",
};

/** The restaurant's coupons: its own to claim, platform ones already in the wallet. Hidden when none or on error. */
export function RestaurantCouponsSection({ slug }: { slug: string }) {
  const f = useCouponFormat();
  const { t } = f;
  const coupons = useRestaurantCoupons(slug);
  const claim = useClaimCoupon(slug);
  if (!coupons.data?.length) return null;

  const onClaim = (coupon: PublicCouponRecord) =>
    claim.mutate(coupon.id, {
      onSuccess: () => notifications.show({ color: "teal", message: t("claim.claimed") }),
      onError: (error) =>
        notifications.show({
          color: "red",
          message: t(`claim.error.${claimErrorKeys[couponErrorCode(error) ?? ""] ?? "generic"}`),
        }),
    });

  return (
    <Card radius="lg" p="lg" style={{ border: `1px solid ${uiColors.border}`, background: uiColors.surface }}>
      <Stack gap="sm">
        <Group gap={8}>
          <IconTicket size={20} color={uiColors.brandPrimary} aria-hidden />
          <Text fw={800} c={uiColors.textPrimary}>{t("claim.title")}</Text>
        </Group>
        {coupons.data.map((coupon) => {
          const discount = mapDiscount(coupon);
          return (
            <Group key={coupon.id} justify="space-between" wrap="nowrap" align="center"
              style={{ borderTop: `1px dashed ${uiColors.border}`, paddingTop: 10 }}>
              <Stack gap={2} style={{ minWidth: 0 }}>
                <Text fw={700}>{coupon.title}</Text>
                <Text size="sm">
                  {f.discount(discount)}
                  {coupon.fundedBy === "PLATFORM" ? ` · ${t("funder.platform")}` : ""}
                </Text>
                <Text size="xs" c={uiColors.textSecondary}>
                  {[...f.conditions(discount, coupon.minSpend), f.validUntil(coupon.validUntil)].join(" · ")}
                </Text>
              </Stack>
              {coupon.claimed === undefined ? (
                // Not signed in as a customer: the server leaves `claimed` out.
                <Button component={Link} href="/login" size="xs" variant="light" color="warmCoral" style={{ flexShrink: 0 }}>
                  {t(coupon.fundedBy === "PLATFORM" ? "claim.signInToUse" : "claim.signIn")}
                </Button>
              ) : coupon.fundedBy === "PLATFORM" ? (
                // Platform coupons need no claim: the server adds them to every wallet.
                <Button component={Link} href="/my/coupons" size="xs" variant="light" color="warmCoral" style={{ flexShrink: 0 }}>
                  {t("claim.inWallet")}
                </Button>
              ) : (
                <Button
                  size="xs"
                  color="warmCoral"
                  variant={coupon.claimed ? "default" : "filled"}
                  disabled={coupon.claimed}
                  loading={claim.isPending && claim.variables === coupon.id}
                  onClick={() => onClaim(coupon)}
                  style={{ flexShrink: 0 }}
                >
                  {coupon.claimed ? t("claim.done") : t("claim.action")}
                </Button>
              )}
            </Group>
          );
        })}
      </Stack>
    </Card>
  );
}

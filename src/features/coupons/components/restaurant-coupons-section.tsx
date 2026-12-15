"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Card, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconChevronDown, IconChevronUp, IconTicket } from "@tabler/icons-react";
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

/** How many coupons a signed-out guest sees before opening the rest. */
const signedOutLimit = 3;

/**
 * The restaurant's coupons. The ones a guest can still claim are always shown; the ones already in the wallet
 * (claimed, and every platform coupon) are folded away. Hidden when there are none or on error.
 */
export function RestaurantCouponsSection({ slug }: { slug: string }) {
  const f = useCouponFormat();
  const { t } = f;
  const coupons = useRestaurantCoupons(slug);
  const claim = useClaimCoupon(slug);
  const [expanded, setExpanded] = useState(false);
  if (!coupons.data?.length) return null;

  // The server leaves `claimed` out unless a customer is signed in.
  const signedIn = coupons.data[0].claimed !== undefined;
  const inWallet = (coupon: PublicCouponRecord) => signedIn && (coupon.claimed || coupon.fundedBy === "PLATFORM");
  const shown = signedIn ? coupons.data.filter((coupon) => !inWallet(coupon)) : coupons.data.slice(0, signedOutLimit);
  const folded = coupons.data.filter((coupon) => !shown.includes(coupon));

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
        {[...shown, ...(expanded ? folded : [])].map((coupon) => {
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
              {!signedIn ? (
                <Button component={Link} href="/login" size="xs" variant="light" color="warmCoral" style={{ flexShrink: 0 }}>
                  {t(coupon.fundedBy === "PLATFORM" ? "claim.signInToUse" : "claim.signIn")}
                </Button>
              ) : inWallet(coupon) ? (
                <Button component={Link} href="/my/coupons" size="xs" variant="light" color="warmCoral" style={{ flexShrink: 0 }}>
                  {t("claim.inWallet")}
                </Button>
              ) : (
                <Button
                  size="xs"
                  color="warmCoral"
                  loading={claim.isPending && claim.variables === coupon.id}
                  onClick={() => onClaim(coupon)}
                  style={{ flexShrink: 0 }}
                >
                  {t("claim.action")}
                </Button>
              )}
            </Group>
          );
        })}
        {folded.length ? (
          <Button
            variant="subtle"
            color="warmCoral"
            size="sm"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            rightSection={expanded ? <IconChevronUp size={16} aria-hidden /> : <IconChevronDown size={16} aria-hidden />}
          >
            {expanded ? t("claim.showLess") : t(signedIn ? "claim.showInWallet" : "claim.showMore", { count: folded.length })}
          </Button>
        ) : null}
      </Stack>
    </Card>
  );
}

"use client";

import Link from "next/link";
import { Button, Group, Image, Stack, Text, Title } from "@mantine/core";
import { useLocale, useTranslations } from "next-intl";
import { StatusBadge, SurfaceCard } from "@/components/ui";
import { useRestaurantCoupons } from "@/features/coupons/hooks/use-coupons";
import { restaurantTimeZone } from "@/lib/date-time";
import { uiColors } from "@/theme";
import type { CommunityPostRecord } from "../data/contract";
import { postAction } from "../domain/posts";

type PostCardProps = {
  post: Omit<CommunityPostRecord, "id" | "publishAt"> & { publishAt: string | null };
  restaurant: { slug: string; name: string };
  /** When the post was loaded; decides whether its coupon is still valid. */
  now: number;
  /** Admin preview: the button is shown but goes nowhere. */
  preview?: boolean;
};

export function usePostDate() {
  const locale = useLocale();
  return (value: string) =>
    new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: restaurantTimeZone })
      .format(new Date(value));
}

const buttonProps = { variant: "light", color: "warmCoral", fullWidth: true } as const;

/** Leads to the coupon on the restaurant page, or to the wallet when the guest already has it. */
function CouponButton({ slug, couponId }: { slug: string; couponId: string | undefined }) {
  const t = useTranslations();
  const coupon = useRestaurantCoupons(slug).data?.find(({ id }) => id === couponId);
  // Platform coupons need no claim: every signed-in guest (`claimed` is set) already has them.
  const inWallet = coupon?.claimed !== undefined && (coupon.claimed || coupon.fundedBy === "PLATFORM");
  return (
    <Button {...buttonProps} component={Link} href={inWallet ? "/my/coupons" : `/restaurants/${slug}#coupons`}>
      {t(inWallet ? "Coupons.claim.inWallet" : "Community.action.COUPON")}
    </Button>
  );
}

export function PostCard({ post, restaurant, now, preview = false }: PostCardProps) {
  const t = useTranslations("Community");
  const date = usePostDate();
  const action = postAction(post, now);

  return (
    <SurfaceCard p="md">
      <Stack gap="sm">
        {post.imageUrl ? <Image src={post.imageUrl} alt="" h={200} radius="md" fit="cover" /> : null}
        <Group justify="space-between" wrap="nowrap">
          <Text size="xs" c={uiColors.textSecondary} truncate>
            {post.publishAt ? `${restaurant.name} · ${date(post.publishAt)}` : restaurant.name}
          </Text>
          <StatusBadge tone={post.type === "OFFER" ? "brand" : "neutral"} style={{ flexShrink: 0 }}>
            {t(`type.${post.type}`)}
          </StatusBadge>
        </Group>
        <Title order={3} size="h4" style={{ overflowWrap: "anywhere" }}>{post.title}</Title>
        <Text size="sm" c={uiColors.textSecondary} style={{ whiteSpace: "pre-line", overflowWrap: "anywhere" }}>{post.body}</Text>
        {action === "COUPON" ? <Text size="sm" fw={700}>{post.coupon?.title}</Text> : null}
        {action === null ? null : preview ? (
          <Button {...buttonProps} component="div">{t(`action.${action}`)}</Button>
        ) : action === "COUPON" ? (
          <CouponButton slug={restaurant.slug} couponId={post.coupon?.id} />
        ) : (
          <Button {...buttonProps} component={Link} href={`/restaurants/${restaurant.slug}#menu`}>
            {t("action.MENU")}
          </Button>
        )}
      </Stack>
    </SurfaceCard>
  );
}

"use client";

import Link from "next/link";
import { Button, Group, Image, Stack, Text, Title } from "@mantine/core";
import { useLocale, useTranslations } from "next-intl";
import { StatusBadge, SurfaceCard } from "@/components/ui";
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

export function PostCard({ post, restaurant, now, preview = false }: PostCardProps) {
  const t = useTranslations("Community");
  const locale = useLocale();
  const date = (value: string) =>
    new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: restaurantTimeZone })
      .format(new Date(value));
  const action = postAction(post, now);
  const buttonProps = { variant: "light", color: "warmCoral", fullWidth: true } as const;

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
        ) : (
          <Button {...buttonProps} component={Link} href={`/restaurants/${restaurant.slug}#${action === "MENU" ? "menu" : "coupons"}`}>
            {t(`action.${action}`)}
          </Button>
        )}
      </Stack>
    </SurfaceCard>
  );
}

"use client";

import { useState } from "react";
import { Button, Group, Loader, SegmentedControl, Text, Title } from "@mantine/core";
import { useTranslations } from "next-intl";
import { BottomNav, MobileShell } from "@/components/layout/customer";
import { useSaveRestaurantAction } from "@/features/restaurants/hooks/use-save-restaurant-action";
import { uiColors } from "@/theme";
import type { CommunityPostTypeCode } from "../data/contract";
import { useRestaurantPosts } from "../hooks/use-community";
import { PostCard } from "./post-card";

export function RestaurantNewsScreen({ restaurant }: { restaurant: { slug: string; name: string } }) {
  const t = useTranslations("Community");
  const posts = useRestaurantPosts(restaurant.slug);
  const follow = useSaveRestaurantAction(restaurant.slug);
  const [type, setType] = useState<"ALL" | CommunityPostTypeCode>("ALL");
  const visible = posts.data?.filter((post) => type === "ALL" || post.type === type);

  return (
    <MobileShell title={t("title")} backHref={`/restaurants/${restaurant.slug}`} bottomNav={<BottomNav activePath="/" />}>
      <Group justify="space-between" wrap="nowrap" pt="xs">
        <Title order={1} size="h2" style={{ minWidth: 0 }}>{restaurant.name}</Title>
        <Button
          radius="xl"
          color="warmCoral"
          variant={follow.isSaved ? "light" : "filled"}
          aria-pressed={follow.isSaved}
          loading={follow.loading}
          disabled={follow.disabled}
          onClick={follow.onToggle}
          style={{ flexShrink: 0 }}
        >
          {t(follow.isSaved ? "following" : "follow")}
        </Button>
      </Group>
      <SegmentedControl
        fullWidth
        aria-label={t("filter")}
        value={type}
        onChange={(value) => setType(value as typeof type)}
        data={[
          { value: "ALL", label: t("all") },
          { value: "NEWS", label: t("type.NEWS") },
          { value: "OFFER", label: t("type.OFFER") },
        ]}
      />
      {posts.isError ? (
        <Text ta="center" c={uiColors.textSecondary}>{t("loadError")}</Text>
      ) : !visible ? (
        <Group justify="center" py="xl"><Loader color="warmCoral" /></Group>
      ) : visible.length === 0 ? (
        <Text ta="center" c={uiColors.textSecondary} py="lg">{t("empty")}</Text>
      ) : (
        visible.map((post) => <PostCard key={post.id} post={post} restaurant={restaurant} now={posts.dataUpdatedAt} />)
      )}
    </MobileShell>
  );
}

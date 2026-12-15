"use client";

import Link from "next/link";
import { Button, Group, Stack, Title } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { uiColors } from "@/theme";
import { useRestaurantPosts } from "../hooks/use-community";
import { PostCard } from "./post-card";

/** The restaurant's latest post with a link to the rest. Hidden when there is none or on error. */
export function RestaurantNewsSection({ restaurant }: { restaurant: { slug: string; name: string } }) {
  const t = useTranslations("Community");
  const posts = useRestaurantPosts(restaurant.slug);
  if (!posts.data?.length) return null;

  return (
    <Stack gap="sm">
      <Group justify="space-between">
        <Title order={2} size="h2" c={uiColors.textPrimary}>{t("heading")}</Title>
        <Button component={Link} href={`/restaurants/${restaurant.slug}/news`} variant="subtle" color="warmCoral"
          rightSection={<IconChevronRight size={16} />}>
          {t("viewAll")}
        </Button>
      </Group>
      <PostCard post={posts.data[0]} restaurant={restaurant} now={posts.dataUpdatedAt} />
    </Stack>
  );
}

"use client";

import Link from "next/link";
import { Button, Group, Image, Stack, Text, Title, UnstyledButton } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { SurfaceCard } from "@/components/ui";
import { uiColors } from "@/theme";
import { useRestaurantPosts } from "../hooks/use-community";
import { usePostDate } from "./post-card";

/** A short teaser of the restaurant's latest post; the news page has the full posts. Hidden when there is none or on error. */
export function RestaurantNewsSection({ restaurant }: { restaurant: { slug: string; name: string } }) {
  const t = useTranslations("Community");
  const posts = useRestaurantPosts(restaurant.slug);
  const date = usePostDate();
  if (!posts.data?.length) return null;
  const post = posts.data[0];
  const newsHref = `/restaurants/${restaurant.slug}/news`;

  return (
    <Stack gap="sm">
      <Group justify="space-between">
        <Title order={2} size="h2" c={uiColors.textPrimary}>{t("heading")}</Title>
        <Button component={Link} href={newsHref} variant="subtle" color="warmCoral"
          rightSection={<IconChevronRight size={16} />}>
          {t("viewAll")}
        </Button>
      </Group>
      <UnstyledButton component={Link} href={newsHref}>
        <SurfaceCard p="sm">
          <Group gap="sm" wrap="nowrap">
            {post.imageUrl ? (
              <Image src={post.imageUrl} alt="" w={72} h={72} radius="md" fit="cover" style={{ flexShrink: 0 }} />
            ) : null}
            <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
              <Title order={3} size="h5" lineClamp={1} style={{ overflowWrap: "anywhere" }}>{post.title}</Title>
              <Text size="sm" c={uiColors.textSecondary} lineClamp={2} style={{ overflowWrap: "anywhere" }}>{post.body}</Text>
              <Text size="xs" c={uiColors.textSecondary}>{`${t(`type.${post.type}`)} · ${date(post.publishAt)}`}</Text>
            </Stack>
            <IconChevronRight size={18} color={uiColors.textSecondary} aria-hidden style={{ flexShrink: 0 }} />
          </Group>
        </SurfaceCard>
      </UnstyledButton>
    </Stack>
  );
}

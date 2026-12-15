"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Group, Loader, Select, Stack, Text, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconPlus } from "@tabler/icons-react";
import { useLocale, useTranslations } from "next-intl";
import { restaurantTimeZone } from "@/lib/date-time";
import { uiColors } from "@/theme";
import type { AdminCommunityPostRecord } from "../data/contract";
import { postState, withStatus } from "../domain/posts";
import { useAdminPosts, useSavePost } from "../hooks/use-community";
import { PostEditorModal } from "./post-editor-modal";

const stateColor = { live: "teal", scheduled: "blue", draft: "gray", hidden: "orange" } as const;

/** System Admin writes, schedules and hides restaurant news. Posts are hidden, never deleted. */
export function SystemAdminCommunityScreen() {
  const t = useTranslations("Community.admin");
  const tPost = useTranslations("Community");
  const locale = useLocale();
  const posts = useAdminPosts();
  const save = useSavePost();
  const [editor, setEditor] = useState<{ post: AdminCommunityPostRecord | null } | null>(null);
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const restaurants = new Map(posts.data?.map(({ restaurant }) => [restaurant.id, restaurant.name]));
  const visible = posts.data?.filter((post) => !restaurantId || post.restaurant.id === restaurantId);
  const dateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: restaurantTimeZone }).format(new Date(value));

  const setHidden = (post: AdminCommunityPostRecord, hidden: boolean) =>
    save.mutate(
      { id: post.id, command: withStatus(post, hidden ? "HIDDEN" : "PUBLISHED") },
      {
        onSuccess: () => notifications.show({ color: "teal", message: t(hidden ? "hidden" : "shown") }),
        onError: () => notifications.show({ color: "red", message: t("saveError") }),
      },
    );

  return (
    <Stack gap="lg">
      <Group justify="space-between" align="flex-start">
        <Stack gap={3}>
          <Title order={1}>{t("title")}</Title>
          <Text c={uiColors.textSecondary}>{t("description")}</Text>
        </Stack>
        <Button leftSection={<IconPlus size={17} />} onClick={() => setEditor({ post: null })}>{t("create")}</Button>
      </Group>

      <Select
        label={t("field.restaurant")}
        placeholder={t("allRestaurants")}
        data={[...restaurants].map(([value, label]) => ({ value, label }))}
        value={restaurantId}
        onChange={setRestaurantId}
        clearable
        searchable
        maw={320}
      />

      {posts.isError ? (
        <Alert color="red">{tPost("loadError")}</Alert>
      ) : !visible ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : visible.length === 0 ? (
        <Text ta="center" c={uiColors.textSecondary} py="lg">{tPost("empty")}</Text>
      ) : (
        visible.map((post) => {
          const state = postState(post, posts.dataUpdatedAt);
          return (
            <Card key={post.id} radius="lg" p="md" withBorder>
              <Stack gap={6}>
                <Group justify="space-between" wrap="nowrap" align="flex-start">
                  <Text fw={800} style={{ minWidth: 0, overflowWrap: "anywhere" }}>{post.title}</Text>
                  <Badge color={stateColor[state]} variant="light" style={{ flexShrink: 0 }}>{t(`state.${state}`)}</Badge>
                </Group>
                <Text size="sm" c={uiColors.textSecondary} lineClamp={2}>{post.body}</Text>
                <Group justify="space-between">
                  <Text size="xs" c={uiColors.textSecondary}>
                    {[post.restaurant.name, tPost(`type.${post.type}`), post.publishAt ? dateTime(post.publishAt) : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                  <Group gap="xs">
                    {state === "draft" ? null : (
                      <Button size="xs" variant="subtle" disabled={save.isPending} onClick={() => setHidden(post, state !== "hidden")}>
                        {t(state === "hidden" ? "show" : "hide")}
                      </Button>
                    )}
                    <Button size="xs" variant="default" onClick={() => setEditor({ post })}>{t("edit")}</Button>
                  </Group>
                </Group>
              </Stack>
            </Card>
          );
        })
      )}

      {editor ? <PostEditorModal post={editor.post} now={posts.dataUpdatedAt} onClose={() => setEditor(null)} /> : null}
    </Stack>
  );
}

"use client";

import { useState } from "react";
import { Alert, Button, Group, Modal, SegmentedControl, Select, SimpleGrid, Stack, Text, TextInput, Textarea } from "@mantine/core";
import { DateTimePicker } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { useRestaurantCoupons } from "@/features/coupons/hooks/use-coupons";
import { getSystemAdminRestaurants } from "@/features/system-admin/data/system-admin-directory";
import { uiColors } from "@/theme";
import { communityErrorCode } from "../data/community-api";
import type { AdminCommunityPostRecord, CommunityPostCoupon } from "../data/contract";
import { emptyPostForm, formToCommand, postToForm, scheduledInstant, type PostForm } from "../domain/posts";
import { useSavePost } from "../hooks/use-community";
import { PostCard } from "./post-card";

/** Create or edit a post, with the guest's card next to the form. */
export function PostEditorModal({ post, now, onClose }: { post: AdminCommunityPostRecord | null; now: number; onClose: () => void }) {
  const t = useTranslations("Community.admin");
  const tPost = useTranslations("Community");
  const save = useSavePost();
  const [form, setForm] = useState<PostForm>(() => (post ? postToForm(post, now) : emptyPostForm));
  const [invalid, setInvalid] = useState(false);
  // shortcut: lists the first 100 active restaurants, search on the server once there are more.
  const restaurants = useQuery({
    queryKey: ["community", "restaurant-options"],
    queryFn: ({ signal }) => getSystemAdminRestaurants({ page: 0, size: 100, status: "ACTIVE" }, signal),
    enabled: post === null,
  });
  const errorCode = communityErrorCode(save.error);
  // The form already checks everything else, so a 400 here is the image URL.
  const errorKey =
    errorCode === "COMMUNITY_INVALID_REQUEST" ? "imageInvalid" : errorCode === "COMMUNITY_COUPON_NOT_AVAILABLE" ? "couponGone" : "saveError";
  const hidden = post?.status === "HIDDEN";
  const set = (patch: Partial<PostForm>) => {
    setInvalid(false);
    setForm((current) => ({ ...current, ...patch }));
  };

  const submit = () => {
    const command = formToCommand(form, post, Date.now());
    if (!command) {
      setInvalid(true);
      return;
    }
    save.mutate(
      { id: post?.id ?? null, command },
      {
        onSuccess: () => {
          notifications.show({ color: "teal", message: t("saved") });
          onClose();
        },
      },
    );
  };

  return (
    <Modal
      opened
      onClose={onClose}
      title={t(post ? "edit" : "create")}
      centered
      size="xl"
      closeOnClickOutside={false}
      closeButtonProps={{ "aria-label": t("cancel") }}
    >
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl">
        <Stack gap="sm">
          {post ? (
            <TextInput label={t("field.restaurant")} value={post.restaurant.name} disabled />
          ) : (
            <Select
              label={t("field.restaurant")}
              required
              searchable
              disabled={restaurants.isPending}
              error={restaurants.isError ? t("restaurantsError") : undefined}
              data={restaurants.data?.items.map(({ id, name }) => ({ value: id, label: name })) ?? []}
              value={form.restaurant?.id ?? null}
              onChange={(id) => {
                const picked = restaurants.data?.items.find((item) => item.id === id);
                // Coupons belong to a restaurant, so switching drops the chosen one.
                set({ restaurant: picked ? { id: picked.id, slug: picked.slug, name: picked.name } : null, coupon: null });
              }}
            />
          )}
          <SegmentedControl
            aria-label={tPost("filter")}
            value={form.type}
            onChange={(type) => set({ type: type as PostForm["type"] })}
            data={(["NEWS", "OFFER"] as const).map((value) => ({ value, label: tPost(`type.${value}`) }))}
          />
          <TextInput label={t("field.title")} required maxLength={200} value={form.title}
            onChange={(event) => set({ title: event.currentTarget.value })} />
          <Textarea label={t("field.body")} required maxLength={2000} autosize minRows={4} maxRows={10} value={form.body}
            onChange={(event) => set({ body: event.currentTarget.value })} />
          <TextInput label={t("field.imageUrl")} description={t("field.imageHint")} maxLength={2000} value={form.imageUrl}
            onChange={(event) => set({ imageUrl: event.currentTarget.value })} />
          <Select
            label={t("field.action")}
            allowDeselect={false}
            data={[
              { value: "NONE", label: t("noAction") },
              { value: "MENU", label: tPost("action.MENU") },
              { value: "COUPON", label: tPost("action.COUPON") },
            ]}
            value={form.action}
            onChange={(action) => set({ action: action as PostForm["action"] })}
          />
          {form.action !== "COUPON" ? null : form.restaurant ? (
            <CouponSelect slug={form.restaurant.slug} value={form.coupon} onChange={(coupon) => set({ coupon })} />
          ) : (
            <Text size="sm" c={uiColors.textSecondary}>{t("pickRestaurantFirst")}</Text>
          )}
          {hidden ? (
            <Text size="sm" c={uiColors.textSecondary}>{t("hiddenHint")}</Text>
          ) : (
            <Stack gap={4}>
              <Text size="sm" fw={500}>{t("field.timing")}</Text>
              <SegmentedControl
                aria-label={t("field.timing")}
                value={form.timing}
                onChange={(timing) => set({ timing: timing as PostForm["timing"] })}
                data={(["draft", "now", "schedule"] as const).map((value) => ({ value, label: t(`timing.${value}`) }))}
              />
            </Stack>
          )}
          {!hidden && form.timing === "schedule" ? (
            <DateTimePicker
              label={t("field.scheduledAt")}
              description={t("field.scheduledHint")}
              required
              valueFormat="DD/MM/YYYY HH:mm"
              value={form.scheduledAt}
              onChange={(scheduledAt) => set({ scheduledAt })}
            />
          ) : null}
        </Stack>

        <Stack gap="xs">
          <Text size="sm" fw={500}>{t("preview")}</Text>
          <PostCard
            preview
            now={now}
            restaurant={form.restaurant ?? { slug: "", name: t("field.restaurant") }}
            post={{
              ...form,
              title: form.title || t("field.title"),
              body: form.body || t("field.body"),
              imageUrl: form.imageUrl.trim() || null,
              publishAt: form.timing === "schedule" && form.scheduledAt
                ? scheduledInstant(form.scheduledAt)
                : post?.publishAt ?? null,
            }}
          />
        </Stack>
      </SimpleGrid>

      {invalid ? <Alert color="red" role="alert" mt="md">{t("invalid")}</Alert> : null}
      {save.isError ? <Alert color="red" role="alert" mt="md">{t(errorKey)}</Alert> : null}
      <Group justify="flex-end" mt="md">
        <Button variant="default" disabled={save.isPending} onClick={onClose}>{t("cancel")}</Button>
        <Button loading={save.isPending} onClick={submit}>{t("save")}</Button>
      </Group>
    </Modal>
  );
}

/** Coupons guests can get at this restaurant now, plus the one already on the post even if it has ended. */
function CouponSelect({ slug, value, onChange }: {
  slug: string;
  value: CommunityPostCoupon | null;
  onChange: (coupon: CommunityPostCoupon | null) => void;
}) {
  const t = useTranslations("Community.admin");
  const coupons = useRestaurantCoupons(slug);
  const options: CommunityPostCoupon[] = (coupons.data ?? []).map(({ id, title, validUntil }) => ({ id, title, validUntil }));
  if (value && !options.some(({ id }) => id === value.id)) options.unshift(value);

  return (
    <Select
      label={t("field.coupon")}
      required
      disabled={coupons.isPending}
      error={coupons.isError ? t("couponsError") : undefined}
      placeholder={coupons.isSuccess && options.length === 0 ? t("noCoupons") : undefined}
      data={options.map(({ id, title }) => ({ value: id, label: title }))}
      value={value?.id ?? null}
      onChange={(id) => onChange(options.find((option) => option.id === id) ?? null)}
    />
  );
}

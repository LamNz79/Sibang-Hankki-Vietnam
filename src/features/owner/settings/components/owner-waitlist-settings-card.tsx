"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Group, Loader, NumberInput, Stack, Text, TextInput, ThemeIcon } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconListNumbers } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  getOwnerServiceSettings,
  updateOwnerServiceSettings,
} from "@/features/restaurants/data/service-settings";
import { uiColors } from "@/theme";

const queryKey = ["owner-service-settings"];

/** Waitlist status (read-only: System Admin enables it) and the owner-editable prefix and max calls. */
export function OwnerWaitlistSettingsCard() {
  const t = useTranslations("OwnerSettings.page.waitlist");
  const queryClient = useQueryClient();
  const [prefixDraft, setPrefixDraft] = useState<string | undefined>(undefined);
  const [maxCallsDraft, setMaxCallsDraft] = useState<number | undefined>(undefined);
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => getOwnerServiceSettings(signal),
    retry: false,
  });
  const prefix = prefixDraft ?? query.data?.waitlistQueuePrefix ?? "";
  const maxCalls = maxCallsDraft ?? query.data?.waitlistMaxCalls ?? 3;
  const prefixValid = /^[A-Z]{1,4}$/.test(prefix);
  const mutation = useMutation({
    mutationFn: () =>
      updateOwnerServiceSettings({
        preOrderMinSubtotal: query.data!.preOrderMinSubtotal,
        waitlistQueuePrefix: prefix,
        waitlistMaxCalls: maxCalls,
      }),
    onSuccess: (settings) => {
      queryClient.setQueryData(queryKey, settings);
      setPrefixDraft(undefined);
      setMaxCallsDraft(undefined);
      notifications.show({ color: "teal", message: t("saved") });
    },
    onError: () => notifications.show({ color: "red", message: t("saveError") }),
  });
  const enabled = query.data?.waitlistEnabled === true;
  const dirty = prefixDraft !== undefined || maxCallsDraft !== undefined;

  return (
    <Card radius="lg" p="md" style={{ background: uiColors.surface, border: `1px solid ${uiColors.border}` }}>
      <Stack gap="md">
        <Group justify="space-between">
          <Group gap="sm">
            <ThemeIcon size={36} radius="md" variant="light" color="warmCoral">
              <IconListNumbers size={18} />
            </ThemeIcon>
            <Text fw={800}>{t("title")}</Text>
          </Group>
          {query.data ? (
            <Badge color={enabled ? "teal" : "gray"} variant="light">
              {enabled ? t("enabled") : t("disabled")}
            </Badge>
          ) : null}
        </Group>
        {query.isLoading ? (
          <Group justify="center"><Loader size="sm" /></Group>
        ) : query.isError ? (
          <Alert color="red">{t("loadError")}</Alert>
        ) : enabled ? (
          <>
            <Text size="sm" c={uiColors.textSecondary}>{t("enabledDescription")}</Text>
            <TextInput
              label={t("prefix")}
              description={t("prefixDescription", { example: `${prefix || "A"}-018` })}
              maxLength={4}
              value={prefix}
              error={prefixValid ? undefined : t("prefixError")}
              onChange={(event) => setPrefixDraft(event.currentTarget.value.toUpperCase().replace(/[^A-Z]/g, ""))}
            />
            <NumberInput
              label={t("maxCalls")}
              description={t("maxCallsDescription")}
              min={1}
              max={10}
              clampBehavior="strict"
              allowDecimal={false}
              value={maxCalls}
              onChange={(value) => setMaxCallsDraft(typeof value === "number" ? value : undefined)}
            />
            <Button
              variant="light"
              color="warmCoral"
              disabled={!dirty || !prefixValid}
              loading={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              {t("save")}
            </Button>
          </>
        ) : (
          <Text size="sm" c={uiColors.textSecondary}>{t("disabledDescription")}</Text>
        )}
      </Stack>
    </Card>
  );
}

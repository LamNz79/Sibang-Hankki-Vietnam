"use client";

import { useState } from "react";
import { Alert, Badge, Button, Card, Group, Loader, NumberInput, Stack, Text, ThemeIcon } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconToolsKitchen3 } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  getOwnerServiceSettings,
  updateOwnerServiceSettings,
} from "@/features/restaurants/data/service-settings";
import { uiColors } from "@/theme";

const queryKey = ["owner-service-settings"];

/** Pre-order status (read-only: System Admin enables it) and the owner-editable minimum subtotal. */
export function OwnerPreOrderSettingsCard() {
  const t = useTranslations("OwnerSettings.page.preOrder");
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<number | null | undefined>(undefined);
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => getOwnerServiceSettings(signal),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (preOrderMinSubtotal: number | null) =>
      updateOwnerServiceSettings({
        preOrderMinSubtotal,
        waitlistQueuePrefix: query.data!.waitlistQueuePrefix,
        waitlistMaxCalls: query.data!.waitlistMaxCalls,
      }),
    onSuccess: (settings) => {
      queryClient.setQueryData(queryKey, settings);
      setDraft(undefined);
      notifications.show({ color: "teal", message: t("saved") });
    },
    onError: () => notifications.show({ color: "red", message: t("saveError") }),
  });
  const enabled = query.data?.preOrderMode === "PAY_AT_RESTAURANT";
  const minSubtotal = draft === undefined ? (query.data?.preOrderMinSubtotal ?? null) : draft;

  return (
    <Card radius="lg" p="md" style={{ background: uiColors.surface, border: `1px solid ${uiColors.border}` }}>
      <Stack gap="md">
        <Group justify="space-between">
          <Group gap="sm">
            <ThemeIcon size={36} radius="md" variant="light" color="warmCoral">
              <IconToolsKitchen3 size={18} />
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
            <NumberInput
              label={t("minSubtotal")}
              description={t("minSubtotalDescription")}
              min={0}
              step={10_000}
              thousandSeparator
              allowDecimal={false}
              suffix=" VND"
              value={minSubtotal ?? ""}
              onChange={(value) => setDraft(typeof value === "number" ? value : null)}
            />
            <Button
              variant="light"
              color="warmCoral"
              disabled={draft === undefined}
              loading={mutation.isPending}
              onClick={() => mutation.mutate(minSubtotal)}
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

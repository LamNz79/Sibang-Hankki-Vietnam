"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Alert, Button, Group, Stack, Text, ThemeIcon } from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import { IconCake } from "@tabler/icons-react";
import { SurfaceCard } from "@/components/ui";
import { uiColors } from "@/theme";
import { rewardErrorCode } from "../data/rewards-api";
import { useSetBirthDate } from "../hooks/use-rewards";

const MIN_AGE = 13;

/** The birth date can be set once (the backend locks it), so the card says so before saving. */
export function BirthDateCard() {
  const t = useTranslations("Rewards.birthDate");
  const save = useSetBirthDate();
  const [value, setValue] = useState<string | null>(null);
  const today = new Date();
  const maxDate = new Date(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate());
  const locked = rewardErrorCode(save.error) === "REWARD_BIRTH_DATE_LOCKED";

  return (
    <SurfaceCard p="md">
      <Stack gap="sm">
        <Group wrap="nowrap" align="flex-start">
          <ThemeIcon size={40} radius="xl" variant="light" color="pink">
            <IconCake size={22} />
          </ThemeIcon>
          <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
            <Text fw={800}>{t("title")}</Text>
            <Text size="sm" c={uiColors.textSecondary}>{t("description")}</Text>
          </Stack>
        </Group>
        <DatePickerInput
          label={t("label")}
          placeholder={t("placeholder")}
          value={value}
          onChange={setValue}
          maxDate={maxDate}
          defaultLevel="decade"
          defaultDate={new Date(today.getFullYear() - 25, 0, 1)}
          valueFormat="DD/MM/YYYY"
        />
        <Text size="xs" c={uiColors.statusWarningText}>{t("once")}</Text>
        {save.isError ? (
          <Alert color="red" role="alert">{locked ? t("locked") : t("error")}</Alert>
        ) : null}
        <Button
          color="warmCoral"
          disabled={!value}
          loading={save.isPending}
          onClick={() =>
            value &&
            save.mutate(value, { onSuccess: () => notifications.show({ color: "teal", message: t("saved") }) })
          }
        >
          {t("save")}
        </Button>
      </Stack>
    </SurfaceCard>
  );
}

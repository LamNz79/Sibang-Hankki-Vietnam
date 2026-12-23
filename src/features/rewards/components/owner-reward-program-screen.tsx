"use client";

import { useState } from "react";
import { Alert, Button, Card, Group, Loader, NumberInput, Stack, Switch, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslations } from "next-intl";
import { OwnerShell } from "@/features/owner/shared";
import { uiColors } from "@/theme";
import type { RewardProgramRecord } from "../data/contract";
import { useRewardProgram, useSaveRewardProgram } from "../hooks/use-rewards";
import {
  emptyRewardCoupon,
  RewardCouponFields,
  rewardCouponFromForm,
  rewardCouponToForm,
  type RewardCouponForm,
} from "./reward-coupon-fields";

export function OwnerRewardProgramScreen() {
  const t = useTranslations("Rewards.owner");
  return (
    <OwnerShell title={t("title")} backHref="/owner/settings">
      <RewardProgramPanel />
    </OwnerShell>
  );
}

/** The restaurant's visit-stamp program: goal, on/off and the reward coupon the restaurant pays for. */
export function RewardProgramPanel() {
  const t = useTranslations("Rewards.owner");
  const program = useRewardProgram();
  if (program.isPending) return <Group justify="center" py="xl"><Loader /></Group>;
  if (program.isError) return <Alert color="red">{t("loadError")}</Alert>;
  // Keyed so a saved program resets the form to what the server stored.
  return <ProgramForm key={program.data?.updatedAt ?? "new"} program={program.data} />;
}

function ProgramForm({ program }: { program: RewardProgramRecord | null }) {
  const t = useTranslations("Rewards.owner");
  const save = useSaveRewardProgram();
  const [goalVisits, setGoalVisits] = useState<number | "">(program?.goalVisits ?? 5);
  const [active, setActive] = useState(program?.active ?? true);
  const [reward, setReward] = useState<RewardCouponForm>(
    program ? rewardCouponToForm(program.reward) : emptyRewardCoupon,
  );
  const rewardRecord = rewardCouponFromForm(reward);
  const valid = rewardRecord !== null && goalVisits !== "" && goalVisits >= 2 && goalVisits <= 20;

  return (
    <Stack gap="md">
      <Text size="sm" c={uiColors.textSecondary}>{t("intro")}</Text>
      <Card radius="lg" p="md" withBorder>
        <Stack gap="sm">
          <Switch
            label={t("active")}
            description={t("activeHint")}
            checked={active}
            onChange={(event) => setActive(event.currentTarget.checked)}
          />
          <NumberInput
            label={t("goalVisits")}
            description={t("goalVisitsHint")}
            value={goalVisits}
            onChange={(value) => setGoalVisits(typeof value === "number" ? value : "")}
            min={2}
            max={20}
            allowDecimal={false}
            allowNegative={false}
            required
          />
        </Stack>
      </Card>
      <Card radius="lg" p="md" withBorder>
        <Stack gap="sm">
          <Text fw={800}>{t("rewardTitle")}</Text>
          <Text size="sm" c={uiColors.textSecondary}>{t("rewardHint")}</Text>
          <RewardCouponFields value={reward} onChange={(patch) => setReward((current) => ({ ...current, ...patch }))} />
        </Stack>
      </Card>
      {save.isError ? <Alert color="red" role="alert">{t("saveError")}</Alert> : null}
      <Button
        color="warmCoral"
        size="md"
        disabled={!valid}
        loading={save.isPending}
        onClick={() =>
          valid &&
          rewardRecord &&
          save.mutate(
            { goalVisits, active, reward: rewardRecord },
            { onSuccess: () => notifications.show({ color: "teal", message: t("saved") }) },
          )
        }
      >
        {t("save")}
      </Button>
    </Stack>
  );
}

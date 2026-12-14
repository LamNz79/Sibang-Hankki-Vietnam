"use client";

import { useState } from "react";
import { Alert, Button, Card, Group, Loader, Stack, Switch, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslations } from "next-intl";
import { MoneyInput } from "@/features/coupons/components/coupon-rules-screen";
import { uiColors } from "@/theme";
import type { BirthdayRuleRecord } from "../data/contract";
import { useBirthdayRule, useSaveBirthdayRule } from "../hooks/use-rewards";
import {
  emptyRewardCoupon,
  RewardCouponFields,
  rewardCouponFromForm,
  rewardCouponToForm,
  type RewardCouponForm,
} from "./reward-coupon-fields";

/** System Admin: the Sibang-paid birthday coupon every customer with a birth date gets once a year. */
export function BirthdayRuleCard() {
  const t = useTranslations("Rewards.admin");
  const rule = useBirthdayRule();
  return (
    <Card radius="lg" p="lg" withBorder>
      <Stack gap="sm">
        <Text fw={800} size="lg">{t("title")}</Text>
        <Text size="sm" c={uiColors.textSecondary}>{t("intro")}</Text>
        {rule.isPending ? (
          <Group justify="center" py="md"><Loader /></Group>
        ) : rule.isError ? (
          <Alert color="red">{t("loadError")}</Alert>
        ) : (
          <BirthdayRuleForm key={rule.data?.id ?? "new"} rule={rule.data} />
        )}
      </Stack>
    </Card>
  );
}

function BirthdayRuleForm({ rule }: { rule: BirthdayRuleRecord | null }) {
  const t = useTranslations("Rewards.admin");
  const save = useSaveBirthdayRule();
  const [reward, setReward] = useState<RewardCouponForm>(rule ? rewardCouponToForm(rule.reward) : emptyRewardCoupon);
  const [budget, setBudget] = useState<number | "">(rule?.budget ?? "");
  const [active, setActive] = useState(rule?.active ?? true);
  const record = rewardCouponFromForm(reward);

  return (
    <Stack gap="sm">
      <RewardCouponFields value={reward} onChange={(patch) => setReward((current) => ({ ...current, ...patch }))} />
      <MoneyInput label={t("budget")} description={t("budgetHint")} value={budget} onChange={setBudget} />
      <Switch label={t("active")} checked={active} onChange={(event) => setActive(event.currentTarget.checked)} />
      {rule ? <Text size="xs" c={uiColors.textSecondary}>{t("issued", { count: rule.issuedCount })}</Text> : null}
      {save.isError ? <Alert color="red" role="alert">{t("saveError")}</Alert> : null}
      <Group justify="flex-end">
        <Button
          disabled={!record}
          loading={save.isPending}
          onClick={() =>
            record &&
            save.mutate(
              { reward: record, budget: budget === "" ? null : budget, active },
              { onSuccess: () => notifications.show({ color: "teal", message: t("saved") }) },
            )
          }
        >
          {t("save")}
        </Button>
      </Group>
    </Stack>
  );
}

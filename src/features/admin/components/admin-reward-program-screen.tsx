"use client";

import { Stack, Title } from "@mantine/core";
import { useTranslations } from "next-intl";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { RewardProgramPanel } from "@/features/rewards/components/owner-reward-program-screen";

/** Desktop restaurant admin: the same visit-stamp program as /owner/rewards. */
export function AdminRewardProgramScreen() {
  const t = useTranslations("Rewards.owner");
  return (
    <AdminShell>
      <Stack gap="xl">
        <Title order={1}>{t("title")}</Title>
        <RewardProgramPanel />
      </Stack>
    </AdminShell>
  );
}

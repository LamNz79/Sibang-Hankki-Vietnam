"use client";

import { Stack, Text, Title } from "@mantine/core";
import { useTranslations } from "next-intl";
import { uiColors } from "@/theme";
import { CouponRulesScreen } from "./coupon-rules-screen";
import { BirthdayRuleCard } from "@/features/rewards/components/birthday-rule-card";
import { CouponSettlementCard } from "./coupon-settlement-card";

/** Sibang-funded coupons and the monthly amounts owed to restaurants. */
export function SystemAdminCouponsScreen() {
  const t = useTranslations("Coupons.rules");
  return (
    <Stack gap="xl">
      <Stack gap={3}>
        <Title order={1}>{t("adminTitle")}</Title>
        <Text c={uiColors.textSecondary}>{t("adminDescription")}</Text>
      </Stack>
      <CouponRulesScreen scope="admin" />
      <BirthdayRuleCard />
      <CouponSettlementCard />
    </Stack>
  );
}

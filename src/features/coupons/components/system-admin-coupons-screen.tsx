"use client";

import { Stack, Tabs, Text, Title } from "@mantine/core";
import { useTranslations } from "next-intl";
import { BirthdayRuleCard } from "@/features/rewards/components/birthday-rule-card";
import { uiColors } from "@/theme";
import { CouponRulesScreen } from "./coupon-rules-screen";
import { CouponSettlementCard } from "./coupon-settlement-card";

/** Sibang-funded coupons, the birthday coupon (its own template, never in the list) and the monthly settlement. */
export function SystemAdminCouponsScreen() {
  const t = useTranslations("Coupons.rules");
  return (
    <Stack gap="xl">
      <Stack gap={3}>
        <Title order={1}>{t("adminTitle")}</Title>
        <Text c={uiColors.textSecondary}>{t("adminDescription")}</Text>
      </Stack>
      <Tabs defaultValue="coupons" keepMounted={false}>
        <Tabs.List mb="lg">
          <Tabs.Tab value="coupons">{t("tabs.coupons")}</Tabs.Tab>
          <Tabs.Tab value="birthday">{t("tabs.birthday")}</Tabs.Tab>
          <Tabs.Tab value="settlement">{t("tabs.settlement")}</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="coupons">
          <CouponRulesScreen scope="admin" />
        </Tabs.Panel>
        <Tabs.Panel value="birthday">
          <BirthdayRuleCard />
        </Tabs.Panel>
        <Tabs.Panel value="settlement">
          <CouponSettlementCard />
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}

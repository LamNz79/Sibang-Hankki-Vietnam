"use client";

import { Stack, Title } from "@mantine/core";
import { useTranslations } from "next-intl";
import { CouponRulesScreen } from "@/features/coupons/components/coupon-rules-screen";
import { AdminShell } from "@/features/admin/components/admin-shell";

/** Desktop restaurant admin: the same restaurant coupon management as /owner/coupons. */
export function AdminCouponsScreen() {
  const t = useTranslations("Coupons.rules");
  return (
    <AdminShell>
      <Stack gap="xl">
        <Title order={1}>{t("ownerTitle")}</Title>
        <CouponRulesScreen scope="owner" />
      </Stack>
    </AdminShell>
  );
}

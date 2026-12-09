"use client";

import { useTranslations } from "next-intl";
import { OwnerShell } from "@/features/owner/shared";
import { CouponRulesScreen } from "./coupon-rules-screen";

export function OwnerCouponsScreen() {
  const t = useTranslations("Coupons.rules");
  return (
    <OwnerShell title={t("ownerTitle")} backHref="/owner/settings">
      <CouponRulesScreen scope="owner" />
    </OwnerShell>
  );
}

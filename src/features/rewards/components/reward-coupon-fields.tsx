"use client";

import { SegmentedControl, SimpleGrid, Stack, Text, TextInput } from "@mantine/core";
import { useTranslations } from "next-intl";
import { MoneyInput } from "@/features/coupons/components/coupon-rules-screen";
import type { RewardCouponRecord } from "../data/contract";

export type RewardCouponForm = {
  title: string;
  discountType: "AMOUNT" | "PERCENT";
  discountValue: number | "";
  maxDiscount: number | "";
  minSpend: number | "";
};

export const emptyRewardCoupon: RewardCouponForm = {
  title: "",
  discountType: "AMOUNT",
  discountValue: "",
  maxDiscount: "",
  minSpend: "",
};

export function rewardCouponToForm(reward: RewardCouponRecord): RewardCouponForm {
  return {
    title: reward.title,
    discountType: reward.discountType,
    discountValue: reward.discountValue,
    maxDiscount: reward.maxDiscount ?? "",
    minSpend: reward.minSpend ?? "",
  };
}

/** null while the form is incomplete; the server validates the rest. */
export function rewardCouponFromForm(form: RewardCouponForm): RewardCouponRecord | null {
  if (!form.title.trim() || form.discountValue === "") return null;
  return {
    title: form.title.trim(),
    description: null,
    discountType: form.discountType,
    discountValue: form.discountValue,
    maxDiscount: form.discountType === "PERCENT" && form.maxDiscount !== "" ? form.maxDiscount : null,
    minSpend: form.minSpend === "" ? null : form.minSpend,
  };
}

/** The coupon a stamp program or the birthday gives: same discount fields as a coupon rule, no dates or limit. */
export function RewardCouponFields({
  value,
  onChange,
}: {
  value: RewardCouponForm;
  onChange: (patch: Partial<RewardCouponForm>) => void;
}) {
  const t = useTranslations("Coupons.rules");
  return (
    <Stack gap="sm">
      <TextInput
        label={t("field.title")}
        value={value.title}
        onChange={(event) => onChange({ title: event.currentTarget.value })}
        maxLength={120}
        required
      />
      <Stack gap={4}>
        <Text size="sm" fw={500}>{t("field.discountType")}</Text>
        <SegmentedControl
          value={value.discountType}
          onChange={(type) => onChange({ discountType: type as RewardCouponForm["discountType"], discountValue: "" })}
          data={[
            { value: "AMOUNT", label: t("field.amount") },
            { value: "PERCENT", label: t("field.percent") },
          ]}
        />
      </Stack>
      <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
        <MoneyInput
          label={value.discountType === "AMOUNT" ? t("field.amountValue") : t("field.percentValue")}
          value={value.discountValue}
          onChange={(discountValue) => onChange({ discountValue })}
          percent={value.discountType === "PERCENT"}
          required
        />
        {value.discountType === "PERCENT" ? (
          <MoneyInput
            label={t("field.maxDiscount")}
            value={value.maxDiscount}
            onChange={(maxDiscount) => onChange({ maxDiscount })}
          />
        ) : null}
        <MoneyInput label={t("field.minSpend")} value={value.minSpend} onChange={(minSpend) => onChange({ minSpend })} />
      </SimpleGrid>
    </Stack>
  );
}

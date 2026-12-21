"use client";

import { useLocale, useTranslations } from "next-intl";
import { restaurantTimeZone } from "@/lib/date-time";
import type { CouponDiscount } from "../domain/coupons";

/** Shared money / date / discount wording for every coupon screen (customer, owner, admin). */
export function useCouponFormat() {
  const t = useTranslations("Coupons");
  const locale = useLocale();
  const money = (value: number) =>
    new Intl.NumberFormat(locale, { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value);
  const date = (value: string, withYear = true) =>
    new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      ...(withYear ? { year: "numeric" } : {}),
      timeZone: restaurantTimeZone,
    }).format(new Date(value));
  // validUntil is exclusive; show the last moment that still counts.
  const lastDay = (validUntil: string, withYear = true) =>
    date(new Date(Date.parse(validUntil) - 1).toISOString(), withYear);

  return {
    t,
    money,
    date,
    lastDay,
    discount: (discount: CouponDiscount) =>
      discount.type === "amount"
        ? t("discount.amount", { amount: money(discount.value) })
        : t("discount.percent", { value: discount.value }),
    conditions: (discount: CouponDiscount, minSpend?: number | null) =>
      [
        minSpend ? t("condition.minSpend", { amount: money(minSpend) }) : null,
        discount.type === "percent" && discount.max ? t("condition.maxDiscount", { amount: money(discount.max) }) : null,
      ].filter((text): text is string => text !== null),
    validUntil: (validUntil: string) => t("validUntil", { date: lastDay(validUntil) }),
    validRange: (validFrom: string, validUntil: string) => `${date(validFrom)} - ${lastDay(validUntil)}`,
  };
}

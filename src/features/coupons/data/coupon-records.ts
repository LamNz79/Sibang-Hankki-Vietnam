import type { Coupon, CouponDiscount } from "../domain/coupons";
import type { CouponDiscountTypeCode, CouponRecord } from "./contract";

const statuses = { AVAILABLE: "available", APPLIED: "applied", USED: "used", EXPIRED: "expired" } as const;
const funders = { RESTAURANT: "restaurant", PLATFORM: "platform" } as const;

/** Any record carrying coupon terms (wallet, public, rule or reservation coupon). */
export function mapDiscount(record: {
  discountType: CouponDiscountTypeCode;
  discountValue: number;
  maxDiscount: number | null;
}): CouponDiscount {
  return record.discountType === "AMOUNT"
    ? { type: "amount", value: record.discountValue }
    : { type: "percent", value: record.discountValue, max: record.maxDiscount ?? undefined };
}

export function mapFunder(code: keyof typeof funders) {
  return funders[code];
}

/** API record -> UI domain model. */
export function mapCouponRecord(record: CouponRecord): Coupon {
  return {
    id: record.id,
    ruleId: record.ruleId,
    fundedBy: funders[record.fundedBy],
    status: statuses[record.status],
    title: record.title,
    description: record.description,
    discount: mapDiscount(record),
    restaurantSlug: record.restaurant?.slug,
    restaurantName: record.restaurant?.name,
    minSpend: record.minSpend ?? undefined,
    validFrom: record.validFrom,
    validUntil: record.validUntil,
    reservationId: record.reservationId ?? undefined,
    usedAt: record.usedAt ?? undefined,
  };
}

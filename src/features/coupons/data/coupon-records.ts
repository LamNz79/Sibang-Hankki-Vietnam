import type { Coupon, CouponDiscount, CouponIneligibleReason } from "../domain/coupons";
import type { CouponIneligibleReasonCode, CouponRecord } from "./contract";

const kinds = { RESTAURANT: "restaurant", BIRTHDAY: "birthday", SHOP: "shop" } as const;
const scopes = { RESTAURANT: "restaurant", SHOP: "shop" } as const;
const statuses = { AVAILABLE: "available", USED: "used", EXPIRED: "expired" } as const;

export const ineligibleReasons: Record<CouponIneligibleReasonCode, CouponIneligibleReason> = {
  NOT_AVAILABLE: "notAvailable",
  SHOP_ONLY: "shopOnly",
  OTHER_RESTAURANT: "otherRestaurant",
  MIN_SPEND: "minSpend",
};

function mapDiscount(record: CouponRecord): CouponDiscount {
  if (record.discountType === "AMOUNT") return { type: "amount", value: record.discountValue ?? 0 };
  if (record.discountType === "PERCENT") {
    return { type: "percent", value: record.discountValue ?? 0, max: record.maxDiscount ?? undefined };
  }
  return { type: "item" };
}

/** API record -> UI domain model. The only place that knows the wire format. */
export function mapCouponRecord(record: CouponRecord): Coupon {
  return {
    id: record.id,
    kind: kinds[record.kind],
    scope: scopes[record.scope],
    status: statuses[record.status],
    title: record.title,
    description: record.description,
    discount: mapDiscount(record),
    restaurantSlug: record.restaurant?.slug,
    restaurantName: record.restaurant?.name,
    minSpend: record.minSpend ?? undefined,
    validFrom: record.validFrom ?? undefined,
    validUntil: record.validUntil,
  };
}

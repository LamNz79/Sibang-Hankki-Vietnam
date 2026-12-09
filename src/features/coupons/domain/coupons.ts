export type CouponStatus = "available" | "applied" | "used" | "expired";
/** Who pays the discount: the restaurant itself, or Sibang (reimbursed to the restaurant). */
export type CouponFunder = "restaurant" | "platform";

export type CouponDiscount =
  | { type: "amount"; value: number }
  | { type: "percent"; value: number; max?: number };

export type Coupon = {
  id: string;
  ruleId: string;
  fundedBy: CouponFunder;
  status: CouponStatus;
  title: string;
  description: string | null;
  discount: CouponDiscount;
  /** undefined for platform coupons: any restaurant that accepts Sibang coupons */
  restaurantSlug?: string;
  restaurantName?: string;
  minSpend?: number;
  validFrom: string;
  /** exclusive */
  validUntil: string;
  reservationId?: string;
  usedAt?: string;
};

export type CouponBooking = {
  restaurantSlug: string;
  /** ISO instant of the reservation */
  startsAt: string;
};

export type CouponIneligibleReason = "notAvailable" | "otherRestaurant" | "outsideValidity";

/**
 * Client-side pre-check so the picker can grey out coupons that cannot work. The server re-checks
 * everything, including whether the restaurant accepts Sibang coupons, which the client cannot see.
 */
export function couponIneligibleReason(coupon: Coupon, booking: CouponBooking): CouponIneligibleReason | null {
  if (coupon.status !== "available") return "notAvailable";
  if (coupon.restaurantSlug && coupon.restaurantSlug !== booking.restaurantSlug) return "otherRestaurant";
  const startsAt = Date.parse(booking.startsAt);
  if (startsAt < Date.parse(coupon.validFrom) || startsAt >= Date.parse(coupon.validUntil)) return "outsideValidity";
  return null;
}

/** Same math as the server at confirmation, so staff see the discount before they confirm. */
export function couponDiscountAmount(discount: CouponDiscount, bill: number): number {
  if (discount.type === "amount") return Math.min(discount.value, bill);
  const raw = Math.floor((bill * discount.value) / 100);
  return discount.max === undefined ? raw : Math.min(raw, discount.max);
}

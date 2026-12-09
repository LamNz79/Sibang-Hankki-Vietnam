/**
 * Coupon API contract (backend PR #78, migration V26). Money is whole VND, sent as JSON numbers;
 * instants are ISO-8601 strings.
 *
 * Tables: coupon_rules (what a coupon is, funded_by RESTAURANT | PLATFORM), issued_coupons (one claim
 * per customer per rule), coupon_redemptions (APPLIED -> CONFIRMED | RELEASED, one per reservation).
 */

export type CouponFundedByCode = "RESTAURANT" | "PLATFORM";
export type CouponDiscountTypeCode = "AMOUNT" | "PERCENT";
/** Derived on the server: USED > EXPIRED > APPLIED > AVAILABLE. */
export type CouponStatusCode = "AVAILABLE" | "APPLIED" | "USED" | "EXPIRED";
export type CouponRedemptionStatusCode = "APPLIED" | "CONFIRMED";

export type CouponErrorCode =
  | "COUPON_INVALID_REQUEST"
  | "COUPON_NOT_FOUND"
  | "COUPON_RESERVATION_NOT_FOUND"
  | "COUPON_SOLD_OUT"
  | "COUPON_ALREADY_CLAIMED"
  | "COUPON_EXPIRED"
  | "COUPON_NOT_AVAILABLE"
  | "COUPON_ALREADY_USED"
  | "COUPON_NOT_APPLICABLE"
  | "COUPON_RESERVATION_STATE"
  | "COUPON_MIN_SPEND"
  | "COUPON_BUDGET_EXCEEDED";

type CouponTerms = {
  fundedBy: CouponFundedByCode;
  title: string;
  description: string | null;
  discountType: CouponDiscountTypeCode;
  discountValue: number;
  /** PERCENT only */
  maxDiscount: number | null;
  minSpend: number | null;
  validFrom: string;
  /** exclusive */
  validUntil: string;
};

/** GET /api/customer/coupons, GET /api/customer/coupons/{id}, POST /api/customer/coupons/claim */
export type CouponRecord = CouponTerms & {
  /** issued_coupons.id */
  id: string;
  ruleId: string;
  status: CouponStatusCode;
  /** null for PLATFORM coupons (any opted-in restaurant) */
  restaurant: { id: string; slug: string; name: string } | null;
  /** set while APPLIED or once USED */
  reservationId: string | null;
  issuedAt: string;
  usedAt: string | null;
};

/** GET /api/restaurants/{slug}/coupons; claimed only when a customer is signed in */
export type PublicCouponRecord = CouponTerms & { id: string; claimed?: boolean };

/** `coupon` on customer and owner reservation responses */
export type ReservationCouponRecord = {
  couponId: string;
  title: string;
  fundedBy: CouponFundedByCode;
  discountType: CouponDiscountTypeCode;
  discountValue: number;
  maxDiscount: number | null;
  minSpend: number | null;
  status: CouponRedemptionStatusCode;
  billAmount: number | null;
  discountAmount: number | null;
};

/** Owner (RESTAURANT) and admin (PLATFORM) view of a rule */
export type CouponRuleRecord = CouponTerms & {
  id: string;
  restaurantId: string | null;
  issueLimit: number | null;
  issuedCount: number;
  /** PLATFORM only */
  budget: number | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

/** POST and PUT body; `active` null keeps the current value on update */
export type CouponRuleCommand = Pick<
  CouponRuleRecord,
  | "title"
  | "description"
  | "discountType"
  | "discountValue"
  | "maxDiscount"
  | "minSpend"
  | "validFrom"
  | "validUntil"
  | "issueLimit"
  | "budget"
  | "active"
>;

/** GET /api/admin/coupons/settlement?month=YYYY-MM */
export type CouponSettlementRecord = {
  month: string;
  restaurants: {
    restaurantId: string;
    restaurantSlug: string;
    restaurantName: string;
    redemptionCount: number;
    discountTotal: number;
  }[];
  totalCount: number;
  totalDiscount: number;
};

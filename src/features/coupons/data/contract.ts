/**
 * PROPOSED coupon API contract. The backend and database for coupons do not exist yet.
 *
 * Shapes follow the current backend conventions (see Sibang-Hankki-Backend migrations V1/V7):
 * uuid ids, camelCase JSON, UPPER_CASE enums, ISO-8601 timestamptz strings, VND as integer.
 * Each field notes the table/column it is expected to come from, so this file can be diffed
 * against the real DB design once it exists.
 *
 * Proposed tables (spec V4 p.04: "Separate coupon rules, issued coupons and redemption records"):
 *  - coupon_rules        what a coupon is (kind, scope, discount, min spend, validity, restaurant_id)
 *  - issued_coupons      one row per coupon given to a user (user_id -> users, rule_id, status)
 *  - coupon_redemptions  one row per use (issued_coupon_id, reservation_id -> reservations,
 *                        discount_amount, confirmed_by -> users, created_at)
 */

export type CouponKindCode = "RESTAURANT" | "BIRTHDAY" | "SHOP";
export type CouponScopeCode = "RESTAURANT" | "SHOP";
export type CouponStatusCode = "AVAILABLE" | "USED" | "EXPIRED";
export type CouponDiscountTypeCode = "AMOUNT" | "PERCENT" | "ITEM";
export type CouponIneligibleReasonCode = "NOT_AVAILABLE" | "SHOP_ONLY" | "OTHER_RESTAURANT" | "MIN_SPEND";

/** GET /api/customer/coupons, GET /api/customer/coupons/{id} */
export type CouponRecord = {
  /** issued_coupons.id */
  id: string;
  /** issued_coupons.rule_id -> coupon_rules.id */
  ruleId: string;
  /** coupon_rules.kind */
  kind: CouponKindCode;
  /** coupon_rules.scope */
  scope: CouponScopeCode;
  /** issued_coupons.status; EXPIRED may be derived from valid_until on read */
  status: CouponStatusCode;
  /** coupon_rules.title / description, localized by the request locale */
  title: string;
  description: string | null;
  /** coupon_rules.discount_type / discount_value (VND for AMOUNT, percent for PERCENT, null for ITEM) */
  discountType: CouponDiscountTypeCode;
  discountValue: number | null;
  /** coupon_rules.max_discount (PERCENT cap, VND) */
  maxDiscount: number | null;
  /** coupon_rules.min_spend (VND) */
  minSpend: number | null;
  /** coupon_rules.restaurant_id -> restaurants; null = any participating restaurant, or Shop */
  restaurant: { id: string; slug: string; name: string } | null;
  /** coupon_rules.valid_from / valid_until */
  validFrom: string | null;
  validUntil: string;
  /** issued_coupons.created_at */
  issuedAt: string;
  /** latest coupon_redemptions.created_at, if used */
  usedAt: string | null;
};

/** POST /api/customer/coupons/eligibility */
export type CouponEligibilityRequest = {
  restaurantSlug: string;
  /** Pre-ordered menu subtotal in VND; the server recomputes it from the order, never trusts it. */
  subtotal: number;
  reservationId?: string;
};

export type CouponEligibilityRecord = {
  couponId: string;
  eligible: boolean;
  reason: CouponIneligibleReasonCode | null;
  /** Server-calculated discount in VND (0 for ITEM coupons). */
  discountAmount: number;
};

/** POST /api/customer/account/reservations/{reservationId}/coupon  body: { couponId } */
export type AppliedCouponRecord = {
  reservationId: string;
  couponId: string;
  discountAmount: number;
};

export type CouponRequestOptions = { locale: string; signal?: AbortSignal };

/** Everything the coupon UI needs from the server. Swap the implementation, not the screens. */
export interface CouponApi {
  listMyCoupons(options: CouponRequestOptions): Promise<CouponRecord[]>;
  getMyCoupon(id: string, options: CouponRequestOptions): Promise<CouponRecord | null>;
  checkEligibility(request: CouponEligibilityRequest, options: CouponRequestOptions): Promise<CouponEligibilityRecord[]>;
  applyToReservation(reservationId: string, couponId: string): Promise<AppliedCouponRecord>;
}

/** Proposed paths, kept here (not in lib/api/endpoints) until the backend exposes them. */
export const proposedCouponEndpoints = {
  myCoupons: "/api/customer/coupons",
  myCoupon: (id: string) => `/api/customer/coupons/${encodeURIComponent(id)}`,
  eligibility: "/api/customer/coupons/eligibility",
  applyToReservation: (reservationId: string) =>
    `/api/customer/account/reservations/${encodeURIComponent(reservationId)}/coupon`,
} as const;

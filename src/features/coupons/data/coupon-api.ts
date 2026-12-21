import { ApiError, apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";
import type {
  CouponErrorCode,
  CouponRecord,
  CouponRuleCommand,
  CouponRuleRecord,
  CouponSettlementRecord,
  PublicCouponRecord,
  ReservationCouponRecord,
} from "./contract";

const read = { cache: "no-store" } as const;

export const couponApi = {
  restaurantCoupons: (slug: string, signal?: AbortSignal) =>
    apiFetch<PublicCouponRecord[]>(apiEndpoints.restaurantCoupons(slug), { ...read, signal }),

  myCoupons: (signal?: AbortSignal) => apiFetch<CouponRecord[]>(apiEndpoints.customerCoupons, { ...read, signal }),
  myCoupon: (id: string, signal?: AbortSignal) =>
    apiFetch<CouponRecord>(apiEndpoints.customerCoupon(id), { ...read, signal }),
  claim: (ruleId: string) => apiSend<CouponRecord>("POST", apiEndpoints.claimCustomerCoupon, { ruleId }),
  attach: (reservationId: string, couponId: string) =>
    apiSend<ReservationCouponRecord>("PUT", apiEndpoints.customerReservationCoupon(reservationId), { couponId }),
  detach: (reservationId: string) => apiSend<void>("DELETE", apiEndpoints.customerReservationCoupon(reservationId)),

  ownerRules: (signal?: AbortSignal) => apiFetch<CouponRuleRecord[]>(apiEndpoints.ownerCoupons, { ...read, signal }),
  saveOwnerRule: (id: string | null, command: CouponRuleCommand) =>
    id
      ? apiSend<CouponRuleRecord>("PUT", apiEndpoints.ownerCoupon(id), command)
      : apiSend<CouponRuleRecord>("POST", apiEndpoints.ownerCoupons, command),
  confirm: (reservationId: string, billAmount: number) =>
    apiSend<ReservationCouponRecord>("POST", apiEndpoints.ownerReservationCoupon(reservationId, "confirm"), {
      billAmount,
    }),
  reject: (reservationId: string, reason: string) =>
    apiSend<void>("POST", apiEndpoints.ownerReservationCoupon(reservationId, "reject"), { reason }),

  adminRules: (signal?: AbortSignal) => apiFetch<CouponRuleRecord[]>(apiEndpoints.adminCoupons, { ...read, signal }),
  saveAdminRule: (id: string | null, command: CouponRuleCommand) =>
    id
      ? apiSend<CouponRuleRecord>("PUT", apiEndpoints.adminCoupon(id), command)
      : apiSend<CouponRuleRecord>("POST", apiEndpoints.adminCoupons, command),
  settlement: (month: string, signal?: AbortSignal) =>
    apiFetch<CouponSettlementRecord>(apiEndpoints.adminCouponSettlement(month), { ...read, signal }),
};

/** The COUPON_* code from an ApiError body, or null for anything else. */
export function couponErrorCode(error: unknown): CouponErrorCode | null {
  if (!(error instanceof ApiError)) return null;
  const body = error.body;
  const code = typeof body === "object" && body !== null && "code" in body ? body.code : null;
  return typeof code === "string" && code.startsWith("COUPON_") ? (code as CouponErrorCode) : null;
}

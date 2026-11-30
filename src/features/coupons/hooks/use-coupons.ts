"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { couponApi } from "../data/coupon-api";
import type { CouponEligibilityRequest } from "../data/contract";
import { ineligibleReasons, mapCouponRecord } from "../data/coupon-records";

export function useMyCoupons() {
  const locale = useLocale();
  return useQuery({
    queryKey: ["coupons", "mine", locale],
    queryFn: async ({ signal }) => (await couponApi.listMyCoupons({ locale, signal })).map(mapCouponRecord),
  });
}

export function useMyCoupon(id: string) {
  const locale = useLocale();
  return useQuery({
    queryKey: ["coupons", "mine", locale, id],
    queryFn: async ({ signal }) => {
      const record = await couponApi.getMyCoupon(id, { locale, signal });
      return record ? mapCouponRecord(record) : null;
    },
  });
}

export function useCouponEligibility(request: CouponEligibilityRequest) {
  const locale = useLocale();
  return useQuery({
    queryKey: ["coupons", "eligibility", locale, request],
    queryFn: async ({ signal }) =>
      (await couponApi.checkEligibility(request, { locale, signal })).map((record) => ({
        couponId: record.couponId,
        reason: record.reason ? ineligibleReasons[record.reason] : null,
        discountAmount: record.discountAmount,
      })),
  });
}

export function useApplyCoupon() {
  return useMutation({
    mutationFn: ({ reservationId, couponId }: { reservationId: string; couponId: string }) =>
      couponApi.applyToReservation(reservationId, couponId),
  });
}

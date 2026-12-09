"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api/client";
import type { CouponRuleCommand } from "../data/contract";
import { couponApi } from "../data/coupon-api";
import { mapCouponRecord } from "../data/coupon-records";

const mine = ["coupons", "mine"];

export function useMyCoupons(enabled = true) {
  return useQuery({
    queryKey: mine,
    queryFn: async ({ signal }) => (await couponApi.myCoupons(signal)).map(mapCouponRecord),
    enabled,
  });
}

/** null when the coupon does not exist or belongs to someone else. */
export function useMyCoupon(id: string) {
  return useQuery({
    queryKey: [...mine, id],
    queryFn: async ({ signal }) => {
      try {
        return mapCouponRecord(await couponApi.myCoupon(id, signal));
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
  });
}

export function useRestaurantCoupons(slug: string) {
  return useQuery({
    queryKey: ["coupons", "restaurant", slug],
    queryFn: ({ signal }) => couponApi.restaurantCoupons(slug, signal),
  });
}

export function useClaimCoupon(slug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: couponApi.claim,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["coupons", "restaurant", slug] }),
        queryClient.invalidateQueries({ queryKey: mine }),
      ]),
  });
}

/** Attaching or detaching changes both the wallet and the reservation's `coupon`. */
function useReservationCouponMutation<V>(fn: (variables: V) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: mine }),
        queryClient.invalidateQueries({ queryKey: ["customer-account-reservations"] }),
      ]),
  });
}

export function useAttachCoupon(reservationId: string) {
  return useReservationCouponMutation((couponId: string) => couponApi.attach(reservationId, couponId));
}

export function useDetachCoupon(reservationId: string) {
  return useReservationCouponMutation(() => couponApi.detach(reservationId));
}

export type CouponRuleScope = "owner" | "admin";

export function useCouponRules(scope: CouponRuleScope) {
  return useQuery({
    queryKey: ["coupons", "rules", scope],
    queryFn: ({ signal }) => (scope === "owner" ? couponApi.ownerRules(signal) : couponApi.adminRules(signal)),
  });
}

export function useSaveCouponRule(scope: CouponRuleScope) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, command }: { id: string | null; command: CouponRuleCommand }) =>
      scope === "owner" ? couponApi.saveOwnerRule(id, command) : couponApi.saveAdminRule(id, command),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["coupons", "rules", scope] }),
  });
}

export function useCouponSettlement(month: string) {
  return useQuery({
    queryKey: ["coupons", "settlement", month],
    queryFn: ({ signal }) => couponApi.settlement(month, signal),
  });
}

/** Staff confirm (with the bill) or reject the coupon a guest attached; refreshes owner reservations. */
export function useOwnerReservationCoupon(reservationId: string) {
  const queryClient = useQueryClient();
  const onSettled = () => queryClient.invalidateQueries({ queryKey: ["owner-reservations"] });
  const confirm = useMutation({
    mutationFn: (billAmount: number) => couponApi.confirm(reservationId, billAmount),
    onSettled,
  });
  const reject = useMutation({
    mutationFn: (reason: string) => couponApi.reject(reservationId, reason),
    onSettled,
  });
  return { confirm, reject };
}

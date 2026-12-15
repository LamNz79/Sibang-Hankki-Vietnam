import type { Coupon } from "@/features/coupons/domain/coupons";
import type { RewardActivityRecord } from "../data/contract";

export type StampCard = {
  goalVisits: number;
  stamps: number;
};

/** One entry per slot: true = stamped. Out-of-range server values are clamped. */
export function stampSlots(card: StampCard): boolean[] {
  const filled = Math.max(0, Math.min(card.stamps, card.goalVisits));
  return Array.from({ length: card.goalVisits }, (_, index) => index < filled);
}

/**
 * Stamp rewards the guest still has, including one attached to a booking. A REWARD_ISSUED activity has the id of
 * its wallet coupon; the birthday coupon has one too, but no restaurant, and has its own card.
 */
export function unusedRewards(activity: RewardActivityRecord[], wallet: Coupon[]): Coupon[] {
  const issued = new Set(activity.filter(({ type }) => type === "REWARD_ISSUED").map(({ id }) => id));
  return wallet.filter(
    ({ id, status, restaurantSlug }) => issued.has(id) && (status === "available" || status === "applied") && restaurantSlug,
  );
}

export function visitsRemaining(card: StampCard): number {
  return Math.max(0, card.goalVisits - Math.max(0, card.stamps));
}

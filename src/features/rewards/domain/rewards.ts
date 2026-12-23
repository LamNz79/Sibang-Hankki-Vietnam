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

/** Cards with a reward to use come first, then the ones closest to their next reward. */
export function sortStampCards<T extends StampCard & { restaurant: { slug: string } }>(cards: T[], rewards: Coupon[]): T[] {
  const ready = new Set(rewards.map(({ restaurantSlug }) => restaurantSlug));
  return [...cards].sort(
    (a, b) =>
      Number(ready.has(b.restaurant.slug)) - Number(ready.has(a.restaurant.slug)) ||
      visitsRemaining(a) - visitsRemaining(b),
  );
}

/** The visit that completes a card logs a stamp and a reward at the same instant; show them as one entry. */
export function mergeCompletedCards(activity: RewardActivityRecord[]): (RewardActivityRecord & { completedCard: boolean })[] {
  const key = (item: RewardActivityRecord) => `${item.restaurantName}|${item.occurredAt}`;
  const keysOf = (type: RewardActivityRecord["type"]) => new Set(activity.filter((item) => item.type === type).map(key));
  const stamps = keysOf("STAMP_EARNED");
  const rewards = keysOf("REWARD_ISSUED");
  return activity
    .filter((item) => item.type !== "STAMP_EARNED" || !rewards.has(key(item)))
    .map((item) => ({ ...item, completedCard: item.type === "REWARD_ISSUED" && stamps.has(key(item)) }));
}

import { describe, expect, it } from "vitest";
import type { Coupon } from "@/features/coupons/domain/coupons";
import type { RewardActivityRecord } from "../data/contract";
import { mergeCompletedCards, sortStampCards, stampSlots, unusedRewards, visitsRemaining } from "./rewards";

const coupon = (id: string, patch: Partial<Coupon> = {}): Coupon => ({
  id, ruleId: "r", fundedBy: "restaurant", status: "available", title: "Free tea", description: null,
  discount: { type: "amount", value: 30_000 }, restaurantSlug: "anan", validFrom: "2026-12-15T00:00:00Z",
  validUntil: "2027-01-14T00:00:00Z", ...patch,
});
const activity = (id: string, type: RewardActivityRecord["type"] = "REWARD_ISSUED"): RewardActivityRecord => ({
  id, type, restaurantName: "Anan", occurredAt: "2026-12-15T00:00:00Z",
});

describe("unusedRewards", () => {
  it("keeps stamp rewards until they are used", () => {
    const wallet = [
      coupon("reward"), coupon("used", { status: "used" }), coupon("attached", { status: "applied" }), coupon("claimed"),
      coupon("birthday", { restaurantSlug: undefined }),
    ];
    const ids = [activity("reward"), activity("attached"), activity("used"), activity("birthday"), activity("claimed", "STAMP_EARNED")];
    expect(unusedRewards(ids, wallet).map(({ id }) => id)).toEqual(["reward", "attached"]);
  });
});

describe("stamp card", () => {
  it("marks stamped slots and counts what is left", () => {
    expect(stampSlots({ goalVisits: 5, stamps: 3 })).toEqual([true, true, true, false, false]);
    expect(visitsRemaining({ goalVisits: 5, stamps: 3 })).toBe(2);
  });

  it("clamps out-of-range stamp counts", () => {
    expect(stampSlots({ goalVisits: 3, stamps: 7 })).toEqual([true, true, true]);
    expect(stampSlots({ goalVisits: 2, stamps: -1 })).toEqual([false, false]);
    expect(visitsRemaining({ goalVisits: 3, stamps: 7 })).toBe(0);
  });
});

describe("sortStampCards", () => {
  it("puts cards with a reward first, then the closest to the goal", () => {
    const card = (slug: string, stamps: number, goalVisits: number) => ({ restaurant: { slug }, stamps, goalVisits });
    const cards = [card("far", 2, 10), card("near", 4, 5), card("anan", 0, 5)];
    expect(sortStampCards(cards, [coupon("reward")]).map(({ restaurant }) => restaurant.slug)).toEqual(["anan", "near", "far"]);
  });
});

describe("mergeCompletedCards", () => {
  it("folds the last stamp into its reward and keeps other entries", () => {
    const earlier = { ...activity("s1", "STAMP_EARNED"), occurredAt: "2026-12-14T00:00:00Z" };
    const birthday = { ...activity("b"), restaurantName: "Sibang" };
    const merged = mergeCompletedCards([activity("reward"), activity("s2", "STAMP_EARNED"), birthday, earlier]);
    expect(merged.map(({ id, completedCard }) => [id, completedCard])).toEqual([["reward", true], ["b", false], ["s1", false]]);
  });
});

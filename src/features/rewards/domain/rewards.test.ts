import { describe, expect, it } from "vitest";
import { demoRewardsApi } from "../data/demo-rewards-api";
import { stampSlots, visitsRemaining } from "./rewards";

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

describe("demoRewardsApi", () => {
  it("returns newest activity first and a birthday coupon linked to the coupon demo", async () => {
    const rewards = await demoRewardsApi.getMyRewards({ locale: "vi" });
    const times = rewards.recentActivity.map((item) => item.occurredAt);
    expect(times).toEqual([...times].sort().reverse());
    expect(rewards.birthdayReward?.couponId).toBe("birthdayDessert");
    expect(rewards.stampCards[0].rewardTitle).toBe("coupon tráng miệng");
  });
});

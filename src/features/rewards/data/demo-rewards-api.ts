/**
 * PROTOTYPE ONLY. In-browser stand-in for the rewards backend, returning the shapes in ./contract.
 * Delete this file when the real RewardsApi is wired in ./rewards-api.ts.
 */
import type { RewardActivityRecord, RewardsApi } from "./contract";

type Locale = "vi" | "en" | "ko";
const pick = (text: Record<Locale, string>, locale: string) => text[(locale in text ? locale : "en") as Locale];

const anan = { id: "00000000-0000-0000-0000-00000000a001", slug: "anan-saigon", name: "Anan Saigon" };

const activity: RewardActivityRecord[] = [
  { id: "birthday-2026", type: "REWARD_ISSUED", restaurantName: anan.name, occurredAt: "2026-11-25T00:00:00+07:00" },
  { id: "stamp-3", type: "STAMP_EARNED", restaurantName: anan.name, occurredAt: "2026-11-21T20:30:00+07:00" },
  { id: "stamp-2", type: "STAMP_EARNED", restaurantName: anan.name, occurredAt: "2026-11-08T20:10:00+07:00" },
];

export const demoRewardsApi: RewardsApi = {
  async getMyRewards({ locale }) {
    return {
      stampCards: [
        {
          programId: "program-anan",
          restaurant: anan,
          goalVisits: 5,
          stamps: 3,
          rewardTitle: pick({ en: "a dessert coupon", vi: "coupon tráng miệng", ko: "디저트 쿠폰" }, locale),
        },
      ],
      birthdayReward: {
        // Same id as the birthday coupon in the coupon demo, so "View coupon" opens it.
        couponId: "birthdayDessert",
        title: pick({ en: "A dessert on us", vi: "Tặng bạn một món tráng miệng", ko: "디저트를 선물해 드려요" }, locale),
        status: "AVAILABLE",
        validFrom: "2026-11-25T00:00:00+07:00",
        validUntil: "2026-12-01T23:59:59+07:00",
      },
      recentActivity: activity,
    };
  },
};

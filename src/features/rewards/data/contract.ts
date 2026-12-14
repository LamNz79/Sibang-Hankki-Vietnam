/**
 * Rewards API contract (backend PR LamNz79/Sibang-Hankki-Backend#81, migration V28): per-restaurant visit
 * stamps and a Sibang-funded birthday coupon. uuid ids, camelCase JSON, ISO-8601 instants, money as whole VND
 * numbers. Reward and birthday coupons are ordinary wallet coupons (see features/coupons).
 */

export type RewardActivityTypeCode = "STAMP_EARNED" | "STAMP_REVERSED" | "REWARD_ISSUED";

export type RestaurantRefRecord = { id: string; slug: string; name: string };

/** One restaurant's stamp card. stamps counts the current cycle (0..goalVisits-1). */
export type StampCardRecord = {
  programId: string;
  restaurant: RestaurantRefRecord;
  goalVisits: number;
  stamps: number;
  /** The reward coupon's title, as the owner wrote it. */
  rewardTitle: string;
};

/** This year's birthday coupon. restaurant is null: it is a Sibang coupon, usable where Sibang coupons are accepted. */
export type BirthdayRewardRecord = {
  /** The wallet coupon id. */
  couponId: string;
  title: string;
  status: "AVAILABLE" | "USED" | "EXPIRED";
  validFrom: string;
  /** Exclusive. */
  validUntil: string;
  restaurant: RestaurantRefRecord | null;
  minSpend: number | null;
};

export type RewardActivityRecord = {
  id: string;
  type: RewardActivityTypeCode;
  /** "Sibang" for the birthday coupon. */
  restaurantName: string;
  occurredAt: string;
};

/** GET /api/customer/rewards */
export type RewardsSummaryRecord = {
  /** YYYY-MM-DD, null until the customer sets it (once). */
  birthDate: string | null;
  stampCards: StampCardRecord[];
  birthdayReward: BirthdayRewardRecord | null;
  /** Newest first, at most 20. */
  recentActivity: RewardActivityRecord[];
};

/** The coupon a program or the birthday gives. */
export type RewardCouponRecord = {
  title: string;
  description: string | null;
  discountType: "AMOUNT" | "PERCENT";
  discountValue: number;
  maxDiscount: number | null;
  minSpend: number | null;
};

/** GET /api/owner/reward-program (204, i.e. null, when there is none). */
export type RewardProgramRecord = {
  id: string;
  goalVisits: number;
  active: boolean;
  rewardRuleId: string;
  reward: RewardCouponRecord;
  updatedAt: string;
};

/** PUT /api/owner/reward-program (OWNER only). goalVisits 2..20. */
export type RewardProgramCommand = { goalVisits: number; active: boolean; reward: RewardCouponRecord };

/** GET /api/admin/rewards/birthday (204, i.e. null, when not set up). */
export type BirthdayRuleRecord = {
  id: string;
  reward: RewardCouponRecord;
  budget: number | null;
  active: boolean;
  issuedCount: number;
  /** Confirmed redemptions. */
  usedCount: number;
  /** Sum of confirmed discounts: what Sibang owes restaurants for this coupon. */
  spent: number;
};

export type BirthdayRuleCommand = { reward: RewardCouponRecord; budget: number | null; active: boolean };

export type RewardErrorCode = "REWARD_INVALID_REQUEST" | "REWARD_NOT_FOUND" | "REWARD_BIRTH_DATE_LOCKED";

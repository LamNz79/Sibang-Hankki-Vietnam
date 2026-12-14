/**
 * PROPOSED rewards API contract (visit stamps + birthday offer). No backend or database exists yet.
 *
 * Shapes follow the current backend conventions (see Sibang-Hankki-Backend migrations V1/V7):
 * uuid ids, camelCase JSON, UPPER_CASE enums, ISO-8601 timestamptz strings.
 * Each field notes the table/column it is expected to come from, so this file can be diffed
 * against the real DB design once it exists.
 *
 * Proposed tables (spec V4 p.05):
 *  - reward_programs   restaurant_id -> restaurants, goal_visits, reward_rule_id -> coupon_rules, active
 *  - reward_stamps     user_id -> users, program_id, reservation_id -> reservations,
 *                      completion_event_key UNIQUE (spec: "unique completion-event keys to prevent
 *                      duplicate rewards"), delta (+1 / -1 for reversals), created_at
 *  - users.birth_date  new nullable column; edit rules still to be decided (spec "birthday data, edit restrictions")
 *  - birthday coupons  issued_coupons with kind BIRTHDAY, UNIQUE (user_id, issue_year)
 *                      (spec: "one issue per account per year")
 */

export type RewardActivityTypeCode = "STAMP_EARNED" | "STAMP_REVERSED" | "REWARD_ISSUED";

/** One restaurant's stamp card. */
export type StampCardRecord = {
  /** reward_programs.id */
  programId: string;
  /** reward_programs.restaurant_id -> restaurants */
  restaurant: { id: string; slug: string; name: string };
  /** reward_programs.goal_visits */
  goalVisits: number;
  /** sum(reward_stamps.delta) in the current cycle, 0..goalVisits-1 */
  stamps: number;
  /** coupon_rules.title of reward_programs.reward_rule_id, localized */
  rewardTitle: string;
};

/** Current birthday coupon, if one was issued this year. */
export type BirthdayRewardRecord = {
  /** issued_coupons.id */
  couponId: string;
  title: string;
  /** issued_coupons.status */
  status: "AVAILABLE" | "USED" | "EXPIRED";
  validFrom: string;
  validUntil: string;
  /** coupon_rules.restaurant_id -> restaurants; null = any restaurant that accepts Sibang coupons */
  restaurant: { slug: string; name: string } | null;
  /** coupon_rules.min_spend (VND) */
  minSpend: number | null;
};

export type RewardActivityRecord = {
  /** reward_stamps.id or issued_coupons.id */
  id: string;
  type: RewardActivityTypeCode;
  restaurantName: string;
  occurredAt: string;
};

/** GET /api/customer/rewards */
export type RewardsSummaryRecord = {
  stampCards: StampCardRecord[];
  birthdayReward: BirthdayRewardRecord | null;
  /** newest first, limited server-side */
  recentActivity: RewardActivityRecord[];
};

export type RewardsRequestOptions = { locale: string; signal?: AbortSignal };

/** Everything the rewards UI needs from the server. Swap the implementation, not the screens. */
export interface RewardsApi {
  getMyRewards(options: RewardsRequestOptions): Promise<RewardsSummaryRecord>;
}

/** Proposed paths, kept here (not in lib/api/endpoints) until the backend exposes them. */
export const proposedRewardsEndpoints = {
  myRewards: "/api/customer/rewards",
} as const;

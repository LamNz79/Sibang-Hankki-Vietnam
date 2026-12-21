import { ApiError, apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";
import type {
  BirthdayRuleCommand,
  BirthdayRuleRecord,
  RewardErrorCode,
  RewardProgramCommand,
  RewardProgramRecord,
  RewardsSummaryRecord,
} from "./contract";

const read = { cache: "no-store" } as const;

export const rewardsApi = {
  myRewards: (signal?: AbortSignal) =>
    apiFetch<RewardsSummaryRecord>(apiEndpoints.customerRewards, { ...read, signal }),
  setBirthDate: (birthDate: string) => apiSend<void>("PUT", apiEndpoints.customerBirthDate, { birthDate }),

  // A 204 comes back as undefined: no program / no birthday coupon yet.
  ownerProgram: async (signal?: AbortSignal) =>
    (await apiFetch<RewardProgramRecord | undefined>(apiEndpoints.ownerRewardProgram, { ...read, signal })) ?? null,
  saveOwnerProgram: (command: RewardProgramCommand) =>
    apiSend<RewardProgramRecord>("PUT", apiEndpoints.ownerRewardProgram, command),

  birthdayRule: async (signal?: AbortSignal) =>
    (await apiFetch<BirthdayRuleRecord | undefined>(apiEndpoints.adminBirthdayReward, { ...read, signal })) ?? null,
  saveBirthdayRule: (command: BirthdayRuleCommand) =>
    apiSend<BirthdayRuleRecord>("PUT", apiEndpoints.adminBirthdayReward, command),
};

/** The REWARD_* code from an ApiError body, or null for anything else. */
export function rewardErrorCode(error: unknown): RewardErrorCode | null {
  if (!(error instanceof ApiError)) return null;
  const body = error.body;
  const code = typeof body === "object" && body !== null && "code" in body ? body.code : null;
  return typeof code === "string" && code.startsWith("REWARD_") ? (code as RewardErrorCode) : null;
}

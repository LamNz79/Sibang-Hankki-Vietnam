import type { RewardsApi } from "./contract";
import { demoRewardsApi } from "./demo-rewards-api";

// shortcut: prototype uses the in-browser demo; when the backend ships, implement RewardsApi with
// apiFetch + proposedRewardsEndpoints (see features/reservations/data for the pattern) and swap it here.
export const rewardsApi: RewardsApi = demoRewardsApi;

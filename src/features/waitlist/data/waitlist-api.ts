import type { WaitlistApi } from "./contract";
import { demoWaitlistApi } from "./demo-waitlist-api";

// shortcut: prototype uses the in-browser demo; when the backend ships, implement WaitlistApi with
// apiFetch + proposedWaitlistEndpoints (see features/reservations/data for the pattern) and swap it here.
export const waitlistApi: WaitlistApi = demoWaitlistApi;

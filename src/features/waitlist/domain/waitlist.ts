import type { WaitlistStaffAction, WaitlistStatusCode } from "../data/contract";

/** "closed" = seated, cancelled or no-show; the ticket is no longer active. */
export type WaitlistStatus = "waiting" | "called" | "closed";

export type WaitlistTicket = {
  id: string;
  queueNumber: string;
  partySize: number;
  restaurantName: string;
  restaurantSlug: string;
  status: WaitlistStatus;
  partiesAhead: number;
};

/** Mirrors the server's transition rules, so staff only see buttons that can succeed. */
export function staffActions(
  status: WaitlistStatusCode,
  callCount: number,
  maxCalls: number,
): WaitlistStaffAction[] {
  if (status !== "WAITING" && status !== "CALLED") return [];
  const actions: WaitlistStaffAction[] = callCount < maxCalls ? ["call", "seat"] : ["seat"];
  if (status === "CALLED") actions.push("no-show");
  actions.push("cancel");
  return actions;
}

import { ApiError, apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";
import type {
  MemberTokenRecord,
  WaitlistEntryRecord,
  WaitlistErrorCode,
  WaitlistRegistrationRequest,
  WaitlistStaffAction,
  WaitlistStaffEntryRecord,
  WaitlistStaffQueueRecord,
  WaitlistVenueSummaryRecord,
} from "./contract";

const read = { cache: "no-store" } as const;

export const waitlistApi = {
  getVenueSummary: (slug: string, signal?: AbortSignal) =>
    apiFetch<WaitlistVenueSummaryRecord>(apiEndpoints.venueWaitlist(slug), { ...read, signal }),
  register: (slug: string, request: WaitlistRegistrationRequest) =>
    apiSend<WaitlistEntryRecord>("POST", apiEndpoints.venueWaitlistEntries(slug), request),

  issueMemberToken: () => apiSend<MemberTokenRecord>("POST", apiEndpoints.customerMemberToken),
  getMyActiveEntries: (signal?: AbortSignal) =>
    apiFetch<WaitlistEntryRecord[]>(`${apiEndpoints.customerWaitlistEntries}?active=true`, { ...read, signal }),
  getMyEntry: (id: string, signal?: AbortSignal) =>
    apiFetch<WaitlistEntryRecord>(apiEndpoints.customerWaitlistEntry(id), { ...read, signal }),
  cancelMyEntry: (id: string) => apiSend<WaitlistEntryRecord>("POST", apiEndpoints.cancelCustomerWaitlistEntry(id)),

  getStaffQueue: (signal?: AbortSignal) =>
    apiFetch<WaitlistStaffQueueRecord>(apiEndpoints.ownerWaitlist, { ...read, signal }),
  staffAction: (id: string, action: WaitlistStaffAction) =>
    apiSend<WaitlistStaffEntryRecord>("POST", apiEndpoints.ownerWaitlistEntryAction(id, action)),
};

/** The waitlist `code` of an ApiError body, or null for anything else (network, 5xx, other features). */
export function waitlistErrorCode(error: unknown): WaitlistErrorCode | null {
  if (!(error instanceof ApiError)) return null;
  const body = error.body;
  const code = typeof body === "object" && body !== null && "code" in body ? body.code : null;
  return typeof code === "string" && code.startsWith("WAITLIST_") ? (code as WaitlistErrorCode) : null;
}

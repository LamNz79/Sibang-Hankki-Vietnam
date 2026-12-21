import { ApiError, apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";
import type { AdminCommunityPostRecord, CommunityErrorCode, CommunityPostCommand, CommunityPostRecord } from "./contract";

const read = { cache: "no-store" } as const;

export const communityApi = {
  restaurantPosts: (slug: string, signal?: AbortSignal) =>
    apiFetch<CommunityPostRecord[]>(apiEndpoints.restaurantPosts(slug), { ...read, signal }),

  adminPosts: (signal?: AbortSignal) =>
    apiFetch<AdminCommunityPostRecord[]>(apiEndpoints.adminCommunityPosts, { ...read, signal }),

  savePost: (id: string | null, command: CommunityPostCommand) =>
    id
      ? apiSend<AdminCommunityPostRecord>("PUT", apiEndpoints.adminCommunityPost(id), command)
      : apiSend<AdminCommunityPostRecord>("POST", apiEndpoints.adminCommunityPosts, command),
};

/** The COMMUNITY_* code from an ApiError body, or null for anything else. */
export function communityErrorCode(error: unknown): CommunityErrorCode | null {
  if (!(error instanceof ApiError)) return null;
  const body = error.body;
  const code = typeof body === "object" && body !== null && "code" in body ? body.code : null;
  return typeof code === "string" && code.startsWith("COMMUNITY_") ? (code as CommunityErrorCode) : null;
}

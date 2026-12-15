import { getCsrfToken } from "@/features/auth/data/session";
import { ApiError, apiFetch } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";
import type { AdminCommunityPostRecord, CommunityErrorCode, CommunityPostCommand, CommunityPostRecord } from "./contract";

const read = { cache: "no-store" } as const;

export const communityApi = {
  restaurantPosts: (slug: string, signal?: AbortSignal) =>
    apiFetch<CommunityPostRecord[]>(apiEndpoints.restaurantPosts(slug), { ...read, signal }),

  adminPosts: (signal?: AbortSignal) =>
    apiFetch<AdminCommunityPostRecord[]>(apiEndpoints.adminCommunityPosts, { ...read, signal }),

  async savePost(id: string | null, command: CommunityPostCommand) {
    const csrf = await getCsrfToken();
    return apiFetch<AdminCommunityPostRecord>(id ? apiEndpoints.adminCommunityPost(id) : apiEndpoints.adminCommunityPosts, {
      method: id ? "PUT" : "POST",
      headers: { [csrf.headerName]: csrf.token },
      body: JSON.stringify(command),
    });
  },
};

/** The COMMUNITY_* code from an ApiError body, or null for anything else. */
export function communityErrorCode(error: unknown): CommunityErrorCode | null {
  if (!(error instanceof ApiError)) return null;
  const body = error.body;
  const code = typeof body === "object" && body !== null && "code" in body ? body.code : null;
  return typeof code === "string" && code.startsWith("COMMUNITY_") ? (code as CommunityErrorCode) : null;
}

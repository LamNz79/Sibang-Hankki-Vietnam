import { apiErrorCode, apiFetch, apiSend } from "@/lib/api/client";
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

export const communityErrorCode = (error: unknown) => apiErrorCode<CommunityErrorCode>(error, "COMMUNITY_");

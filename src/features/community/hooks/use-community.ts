"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { communityApi } from "../data/community-api";
import type { CommunityPostCommand } from "../data/contract";

export function useRestaurantPosts(slug: string) {
  return useQuery({
    queryKey: ["community", "restaurant", slug],
    queryFn: ({ signal }) => communityApi.restaurantPosts(slug, signal),
  });
}

export function useAdminPosts() {
  return useQuery({ queryKey: ["community", "admin"], queryFn: ({ signal }) => communityApi.adminPosts(signal) });
}

export function useSavePost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, command }: { id: string | null; command: CommunityPostCommand }) => communityApi.savePost(id, command),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["community"] }),
  });
}

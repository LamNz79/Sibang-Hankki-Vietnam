"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { WaitlistRegistrationRequest, WaitlistStaffAction } from "../data/contract";
import { waitlistApi } from "../data/waitlist-api";
import { mapWaitlistEntryRecord } from "../data/waitlist-records";

// shortcut: in-app polling stands in for push notifications (V1: in-app only); move to SSE/push when added.
const POLL_MS = 15_000;

export function useVenueWaitlist(restaurantSlug: string | undefined) {
  return useQuery({
    queryKey: ["waitlist", "venue", restaurantSlug],
    queryFn: ({ signal }) => waitlistApi.getVenueSummary(restaurantSlug!, signal),
    enabled: Boolean(restaurantSlug),
    refetchInterval: POLL_MS,
  });
}

export function useRegisterWaitlist(restaurantSlug: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: WaitlistRegistrationRequest) =>
      waitlistApi.register(restaurantSlug!, request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["waitlist", "venue", restaurantSlug] }),
  });
}

export function useMemberToken(enabled: boolean) {
  return useQuery({
    queryKey: ["waitlist", "member-token"],
    queryFn: () => waitlistApi.issueMemberToken(),
    enabled,
    retry: false,
    gcTime: 0,
    // Tokens live 120 s; refresh with margin so the QR on screen always scans.
    refetchInterval: 90_000,
  });
}

export function useMyActiveWaitlist() {
  return useQuery({
    queryKey: ["waitlist", "mine"],
    queryFn: async ({ signal }) => (await waitlistApi.getMyActiveEntries(signal)).map(mapWaitlistEntryRecord),
    retry: false,
    refetchInterval: POLL_MS,
  });
}

export function useWaitlistEntry(entryId: string) {
  return useQuery({
    queryKey: ["waitlist", "entry", entryId],
    queryFn: async ({ signal }) => mapWaitlistEntryRecord(await waitlistApi.getMyEntry(entryId, signal)),
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === "closed" ? false : POLL_MS),
  });
}

export function useCancelMyWaitlistEntry(entryId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => mapWaitlistEntryRecord(await waitlistApi.cancelMyEntry(entryId)),
    onSuccess: (ticket) => {
      queryClient.setQueryData(["waitlist", "entry", entryId], ticket);
      return queryClient.invalidateQueries({ queryKey: ["waitlist", "mine"] });
    },
  });
}

export function useStaffWaitlist() {
  return useQuery({
    queryKey: ["waitlist", "staff"],
    queryFn: ({ signal }) => waitlistApi.getStaffQueue(signal),
    retry: false,
    refetchInterval: POLL_MS,
  });
}

export function useStaffWaitlistAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action }: { id: string; action: WaitlistStaffAction }) => waitlistApi.staffAction(id, action),
    // Refetch even on a 409: someone else may have moved the entry.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["waitlist", "staff"] }),
  });
}

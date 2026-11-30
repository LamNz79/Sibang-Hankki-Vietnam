"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { WaitlistRegistrationRequest } from "../data/contract";
import { waitlistApi } from "../data/waitlist-api";
import { mapWaitlistEntryRecord } from "../data/waitlist-records";

export function useVenueWaitlist(restaurantSlug: string) {
  return useQuery({
    queryKey: ["waitlist", "venue", restaurantSlug],
    queryFn: ({ signal }) => waitlistApi.getVenueSummary(restaurantSlug, { signal }),
  });
}

export function useRegisterWaitlist(restaurantSlug: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (request: WaitlistRegistrationRequest) =>
      mapWaitlistEntryRecord(await waitlistApi.register(restaurantSlug, request)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["waitlist", "venue", restaurantSlug] }),
  });
}

export function useWaitlistEntry(entryId: string) {
  return useQuery({
    queryKey: ["waitlist", "entry", entryId],
    queryFn: async ({ signal }) => {
      const record = await waitlistApi.getMyEntry(entryId, { signal });
      return record ? mapWaitlistEntryRecord(record) : null;
    },
  });
}

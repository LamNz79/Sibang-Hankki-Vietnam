import type {
  BusinessHour,
  BusinessHoursUpdate,
  SlotRegeneration,
} from "@/features/owner/settings/data/business-hours";
import type { ConfirmationMode } from "@/features/owner/settings/data/owner-settings";
import { apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export type SystemAdminBookingSettings = {
  confirmationMode: ConfirmationMode;
  manualConfirmationMinPartySize: number | null;
  guestCapacity: number;
  slotIntervalMinutes: number;
  diningDurationMinutes: number;
  bookingWindowDays: number;
  minimumPartySize: number;
  maximumOnlinePartySize: number;
  largePartyThreshold: number;
  cancellationCutoffMinutes: number | null;
  noShowGraceMinutes: number | null;
};

export function getSystemAdminBookingSettings(id: string, signal?: AbortSignal) {
  return apiFetch<SystemAdminBookingSettings>(
    apiEndpoints.systemAdminRestaurantBookingSettings(id),
    { cache: "no-store", signal },
  );
}

export function updateSystemAdminBookingSettings(
  id: string,
  settings: SystemAdminBookingSettings,
) {
  return apiSend<SystemAdminBookingSettings>(
    "PUT",
    apiEndpoints.systemAdminRestaurantBookingSettings(id),
    settings,
  );
}

export function getSystemAdminBusinessHours(id: string, signal?: AbortSignal) {
  return apiFetch<BusinessHour[]>(
    apiEndpoints.systemAdminRestaurantBusinessHours(id),
    { cache: "no-store", signal },
  );
}

export function updateSystemAdminBusinessHours(id: string, hours: BusinessHour[]) {
  return apiSend<BusinessHoursUpdate>(
    "PUT",
    apiEndpoints.systemAdminRestaurantBusinessHours(id),
    { hours },
  );
}

export function regenerateSystemAdminRestaurantSlots(id: string) {
  return apiSend<SlotRegeneration>(
    "POST",
    apiEndpoints.regenerateSystemAdminRestaurantSlots(id),
  );
}

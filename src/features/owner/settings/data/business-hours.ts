import { apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export type BusinessHour = {
  dayOfWeek: number;
  opensAt: string;
  closesAt: string;
};

export type SlotRegeneration = {
  deletedSlots: number;
  generatedSlots: number;
};

export type BusinessHoursUpdate = SlotRegeneration & {
  hours: BusinessHour[];
};

export function getBusinessHours(signal?: AbortSignal) {
  return apiFetch<BusinessHour[]>(apiEndpoints.ownerBusinessHours, {
    cache: "no-store",
    signal,
  });
}

export const updateBusinessHours = (hours: BusinessHour[]) =>
  apiSend<BusinessHoursUpdate>("PUT", apiEndpoints.ownerBusinessHours, { hours });

export const regenerateSlots = () =>
  apiSend<SlotRegeneration>("POST", apiEndpoints.regenerateOwnerSlots);

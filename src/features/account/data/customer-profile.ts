import { apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export type CustomerProfile = {
  id: string;
  userid: string;
  name: string;
  email: string;
  phone: string | null;
};

export type CustomerProfileUpdate = Pick<CustomerProfile, "name" | "email" | "phone">;

export function getCustomerProfile(signal?: AbortSignal) {
  return apiFetch<CustomerProfile>(apiEndpoints.customerProfile, {
    cache: "no-store",
    signal,
  });
}

export function updateCustomerProfile(profile: CustomerProfileUpdate) {
  return apiSend<CustomerProfile>("PUT", apiEndpoints.customerProfile, profile);
}

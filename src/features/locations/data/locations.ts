import { apiFetch } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export type LocationProvince = {
  code: number;
  codename: string;
  name: string;
  divisionType: string;
};

export type LocationWard = LocationProvince & {
  provinceCode: number;
};

export type LocationSelection = {
  label: string;
  provinceCode: number;
  wardCode: number | null;
};

export function getLocationProvinces(signal?: AbortSignal) {
  return apiFetch<LocationProvince[]>(apiEndpoints.locationProvinces, {
    cache: "no-store",
    signal,
  });
}

export function getLocationWards(provinceCode: number, signal?: AbortSignal) {
  return apiFetch<LocationWard[]>(apiEndpoints.locationWards(provinceCode), {
    cache: "no-store",
    signal,
  });
}

const wardCollator = new Intl.Collator("vi", { numeric: true });

/** Alphabetical, with "Phường 2" before "Phường 10". */
export function sortWardsByName<T extends { name: string }>(wards: T[]) {
  return [...wards].sort((a, b) => wardCollator.compare(a.name, b.name));
}

/**
 * PROTOTYPE ONLY. In-browser stand-in for the waitlist backend, returning the shapes in ./contract.
 * Delete this file when the real WaitlistApi is wired in ./waitlist-api.ts.
 */
import { formatQueueNumber } from "../domain/waitlist";
import type { WaitlistApi, WaitlistEntryRecord, WaitlistRestaurantRecord } from "./contract";

const restaurant: WaitlistRestaurantRecord = {
  id: "00000000-0000-0000-0000-00000000a001",
  slug: "anan-saigon",
  name: "Anan Saigon",
  cuisineType: "Vietnamese",
  citySlug: "ho-chi-minh-city",
  cityName: "Ho Chi Minh City",
};

let nextSequence = 18;
let waitingParties = 8;

const sampleEntry = (id: string, status: WaitlistEntryRecord["status"]): WaitlistEntryRecord => ({
  id,
  restaurant: { id: restaurant.id, slug: restaurant.slug, name: restaurant.name },
  queueNumber: formatQueueNumber(18),
  partySize: 2,
  registrationMethod: "MEMBER_QR",
  status,
  createdAt: "2026-11-26T18:40:00+07:00",
  calledAt: status === "CALLED" ? "2026-11-26T19:02:00+07:00" : null,
});

const entries = new Map<string, WaitlistEntryRecord>([
  ["demo-waiting", sampleEntry("demo-waiting", "WAITING")],
  ["demo-called", sampleEntry("demo-called", "CALLED")],
]);

export const demoWaitlistApi: WaitlistApi = {
  async getVenueSummary(slug) {
    return { restaurant: { ...restaurant, slug }, enabled: true, serviceDate: "2026-11-26", waitingParties };
  },
  async register(slug, request) {
    // Server owns numbering; the demo only fakes the sequence.
    const entry: WaitlistEntryRecord = {
      id: request.idempotencyKey,
      restaurant: { id: restaurant.id, slug, name: restaurant.name },
      queueNumber: formatQueueNumber(nextSequence++),
      partySize: request.partySize,
      registrationMethod: request.method,
      status: "WAITING",
      createdAt: new Date().toISOString(),
      calledAt: null,
    };
    waitingParties++;
    entries.set(entry.id, entry);
    return entry;
  },
  async getMyEntry(id) {
    return entries.get(id) ?? null;
  },
};

/** PROTOTYPE ONLY: real tablets get the restaurant from the owner/staff session or the URL. */
export const demoVenueSlug = restaurant.slug;
/** PROTOTYPE ONLY: stands in for the token decoded from a scanned member QR. */
export const demoMemberToken = "demo-member-token";

/**
 * PROPOSED on-site waitlist API contract. The backend and database for the waitlist do not exist yet.
 *
 * Shapes follow the current backend conventions (see Sibang-Hankki-Backend migrations V1/V7):
 * uuid ids, camelCase JSON, UPPER_CASE enums, ISO-8601 timestamptz strings, idempotency keys on creates.
 * Each field notes the table/column it is expected to come from, so this file can be diffed
 * against the real DB design once it exists.
 *
 * Proposed tables (spec V4 p.01-02):
 *  - waitlist_entries   restaurant_id -> restaurants, service_date, sequence (unique per restaurant+date),
 *                       queue_number, party_size, registration_method, customer_id -> users (MEMBER_QR),
 *                       customer_phone (PHONE), status, called_at, seated_at, idempotency_key, created_at
 *  - waitlist_events    like reservation_events: REGISTERED, CALLED, SEATED, CANCELLED, NO_SHOW, NOTIFIED
 *  - restaurant setting waitlist_enabled (spec p.14 "Waitlist · Enabled · Restaurant-level")
 */

export type WaitlistStatusCode = "WAITING" | "CALLED" | "SEATED" | "CANCELLED" | "NO_SHOW";
export type WaitlistRegistrationMethodCode = "PHONE" | "MEMBER_QR";

export type WaitlistRestaurantRecord = {
  /** restaurants.id / slug / name / cuisine_type / city_slug */
  id: string;
  slug: string;
  name: string;
  cuisineType: string | null;
  citySlug: string;
  /** display name resolved from city_slug */
  cityName: string;
};

/** GET /api/venue/restaurants/{slug}/waitlist  (venue tablet, owner/staff session) */
export type WaitlistVenueSummaryRecord = {
  restaurant: WaitlistRestaurantRecord;
  /** restaurant setting waitlist_enabled */
  enabled: boolean;
  /** waitlist_entries.service_date for "Today" */
  serviceDate: string;
  /** count of WAITING entries for serviceDate */
  waitingParties: number;
};

/** POST /api/venue/restaurants/{slug}/waitlist/entries */
export type WaitlistRegistrationRequest = {
  idempotencyKey: string;
  partySize: number;
} & (
  | { method: "PHONE"; phone: string }
  /** Short-lived signed token from the customer's member QR; never a raw user id. */
  | { method: "MEMBER_QR"; memberToken: string }
);

/** Response of the POST above, and GET /api/customer/waitlist/entries/{id} */
export type WaitlistEntryRecord = {
  /** waitlist_entries.id */
  id: string;
  restaurant: Pick<WaitlistRestaurantRecord, "id" | "slug" | "name">;
  /** waitlist_entries.queue_number, e.g. "A-018" (server-generated from sequence) */
  queueNumber: string;
  partySize: number;
  registrationMethod: WaitlistRegistrationMethodCode;
  status: WaitlistStatusCode;
  createdAt: string;
  calledAt: string | null;
};

export type WaitlistRequestOptions = { signal?: AbortSignal };

/** Everything the waitlist UI needs from the server. Swap the implementation, not the screens. */
export interface WaitlistApi {
  getVenueSummary(restaurantSlug: string, options?: WaitlistRequestOptions): Promise<WaitlistVenueSummaryRecord>;
  register(restaurantSlug: string, request: WaitlistRegistrationRequest): Promise<WaitlistEntryRecord>;
  getMyEntry(entryId: string, options?: WaitlistRequestOptions): Promise<WaitlistEntryRecord | null>;
}

/** Proposed paths, kept here (not in lib/api/endpoints) until the backend exposes them. */
export const proposedWaitlistEndpoints = {
  venueSummary: (slug: string) => `/api/venue/restaurants/${encodeURIComponent(slug)}/waitlist`,
  venueEntries: (slug: string) => `/api/venue/restaurants/${encodeURIComponent(slug)}/waitlist/entries`,
  myEntry: (id: string) => `/api/customer/waitlist/entries/${encodeURIComponent(id)}`,
} as const;

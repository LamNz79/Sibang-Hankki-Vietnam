/**
 * On-site waitlist API (backend V25, Sibang-Hankki-Backend PR #77).
 * uuid ids, camelCase JSON, UPPER_CASE enums, ISO-8601 timestamps.
 */

export type WaitlistStatusCode = "WAITING" | "CALLED" | "SEATED" | "CANCELLED" | "NO_SHOW";
export type WaitlistRegistrationMethodCode = "PHONE" | "MEMBER_QR";

/** `code` of a 4xx waitlist error body. */
export type WaitlistErrorCode =
  | "WAITLIST_DISABLED"
  | "WAITLIST_ALREADY_QUEUED"
  | "WAITLIST_MAX_CALLS_REACHED"
  | "WAITLIST_INVALID_TRANSITION"
  | "WAITLIST_IDEMPOTENCY_CONFLICT"
  | "WAITLIST_MEMBER_TOKEN_INVALID"
  | "WAITLIST_INVALID_REQUEST"
  | "WAITLIST_FORBIDDEN"
  | "WAITLIST_NOT_FOUND";

export type WaitlistRestaurantRecord = {
  id: string;
  slug: string;
  name: string;
  cuisineType: string | null;
  citySlug: string;
  cityName: string;
};

/** GET /api/venue/restaurants/{slug}/waitlist (venue tablet, OWNER/STAFF of that restaurant) */
export type WaitlistVenueSummaryRecord = {
  restaurant: WaitlistRestaurantRecord;
  enabled: boolean;
  /** today in the restaurant's timezone, YYYY-MM-DD */
  serviceDate: string;
  /** WAITING entries of serviceDate */
  waitingParties: number;
};

/** POST /api/venue/restaurants/{slug}/waitlist/entries: 201 created, 200 on an idempotent replay. */
export type WaitlistRegistrationRequest = {
  idempotencyKey: string;
  partySize: number;
} & (
  /** Optional guest name, at most 120 characters; blank is sent as absent. */
  | { method: "PHONE"; phone: string; customerName?: string }
  /** Signed 120 s token from the customer's member QR; never a raw user id. */
  | { method: "MEMBER_QR"; memberToken: string }
);

/** Venue registration response and every /api/customer/waitlist/** response. */
export type WaitlistEntryRecord = {
  id: string;
  restaurant: Pick<WaitlistRestaurantRecord, "id" | "slug" | "name">;
  /** server-generated, e.g. "A-018" */
  queueNumber: string;
  partySize: number;
  registrationMethod: WaitlistRegistrationMethodCode;
  status: WaitlistStatusCode;
  createdAt: string;
  calledAt: string | null;
  /** active entries with a lower number on the same day; 0 once closed */
  partiesAhead: number;
};

/** /api/owner/waitlist/** responses: the entry plus what staff need at the counter. */
export type WaitlistStaffEntryRecord = WaitlistEntryRecord & {
  customerName: string | null;
  customerPhone: string | null;
  callCount: number;
  seatedAt: string | null;
  closedAt: string | null;
  cancelReason: string | null;
  /** The walk-in reservation created when staff seated the entry; null if none could be created. */
  reservationId: string | null;
};

/** GET /api/owner/waitlist?date=YYYY-MM-DD (defaults to today) */
export type WaitlistStaffQueueRecord = {
  serviceDate: string;
  enabled: boolean;
  maxCalls: number;
  entries: WaitlistStaffEntryRecord[];
};

/** POST /api/customer/member-token */
export type MemberTokenRecord = { token: string; expiresAt: string };

export type WaitlistStaffAction = "call" | "seat" | "no-show" | "cancel";

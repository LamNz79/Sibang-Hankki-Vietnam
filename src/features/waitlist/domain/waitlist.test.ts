import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { WaitlistEntryRecord } from "../data/contract";
import { waitlistErrorCode } from "../data/waitlist-api";
import { mapWaitlistEntryRecord } from "../data/waitlist-records";
import { staffActions } from "./waitlist";

const record: WaitlistEntryRecord = {
  id: "e1",
  restaurant: { id: "r1", slug: "anan-saigon", name: "Anan Saigon" },
  queueNumber: "A-018",
  partySize: 2,
  registrationMethod: "MEMBER_QR",
  status: "CALLED",
  createdAt: "2026-12-08T11:40:00Z",
  calledAt: "2026-12-08T12:02:00Z",
  partiesAhead: 0,
};

describe("waitlist records", () => {
  it("maps wire statuses, closing seated/cancelled/no-show tickets", () => {
    expect(mapWaitlistEntryRecord(record)).toMatchObject({ status: "called", queueNumber: "A-018", restaurantSlug: "anan-saigon" });
    expect(mapWaitlistEntryRecord({ ...record, status: "WAITING", partiesAhead: 3 })).toMatchObject({ status: "waiting", partiesAhead: 3 });
    for (const status of ["SEATED", "CANCELLED", "NO_SHOW"] as const) {
      expect(mapWaitlistEntryRecord({ ...record, status }).status).toBe("closed");
    }
  });
});

describe("staffActions", () => {
  it("offers call, seat and cancel while waiting, and no-show only after a call", () => {
    expect(staffActions("WAITING", 0, 3)).toEqual(["call", "seat", "cancel"]);
    expect(staffActions("CALLED", 1, 3)).toEqual(["call", "seat", "no-show", "cancel"]);
  });

  it("drops call once the restaurant's max calls is reached", () => {
    expect(staffActions("CALLED", 3, 3)).toEqual(["seat", "no-show", "cancel"]);
  });

  it("offers nothing on closed entries", () => {
    expect(staffActions("SEATED", 1, 3)).toEqual([]);
    expect(staffActions("NO_SHOW", 3, 3)).toEqual([]);
    expect(staffActions("CANCELLED", 0, 3)).toEqual([]);
  });
});

describe("waitlistErrorCode", () => {
  it("reads WAITLIST_* codes from an ApiError body and ignores everything else", () => {
    expect(waitlistErrorCode(new ApiError(409, "409", { code: "WAITLIST_ALREADY_QUEUED" }))).toBe("WAITLIST_ALREADY_QUEUED");
    expect(waitlistErrorCode(new ApiError(409, "409", { code: "PRE_ORDER_NO_AVAILABLE_MENU" }))).toBeNull();
    expect(waitlistErrorCode(new ApiError(500, "500"))).toBeNull();
    expect(waitlistErrorCode(new Error("offline"))).toBeNull();
  });
});

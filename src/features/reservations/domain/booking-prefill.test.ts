import { describe, expect, it } from "vitest";
import { parseBookingPrefill } from "@/features/reservations/domain/booking-prefill";

const policy = { minimumPartySize: 1, maximumOnlinePartySize: 8 };
const parse = (params: Parameters<typeof parseBookingPrefill>[0]) =>
  parseBookingPrefill(params, policy, "2026-12-02", "2026-12-31");

describe("parseBookingPrefill", () => {
  it("keeps valid date, time and party size from the URL", () => {
    expect(parse({ date: "2026-12-02", time: "14:30", guests: "4" })).toEqual({
      date: "2026-12-02",
      time: "14:30",
      guests: 4,
    });
  });

  it("drops dates outside the booking window or malformed", () => {
    expect(parse({ date: "2026-12-01" })).toEqual({});
    expect(parse({ date: "2027-01-01" })).toEqual({});
    expect(parse({ date: "12/05/2026" })).toEqual({});
  });

  it("drops malformed times and out-of-policy party sizes", () => {
    expect(parse({ time: "25:00", guests: "9" })).toEqual({});
    expect(parse({ time: "9:30", guests: "0" })).toEqual({});
    expect(parse({ guests: "2.5" })).toEqual({});
    expect(parse({})).toEqual({});
  });
});

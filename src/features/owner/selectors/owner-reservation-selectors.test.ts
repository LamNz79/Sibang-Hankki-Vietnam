import { describe, expect, it } from "vitest";
import {
  canOwnerReservationCheckIn,
  countOwnerReservationGuestFilter,
  findOwnerReservationByCheckInToken,
  getAlternativeSearchDates,
  getOwnerReservationDisplayStatus,
  isOwnerReservationActionRequired,
  isOwnerReservationActive,
  matchesOwnerReservationGuestFilters,
  matchesOwnerReservationSearch,
  selectOwnerArrivalsForDay,
  selectOwnerPendingFrom,
  selectRecentCustomerCancellations,
  sortOwnerReservationsPendingFirst,
} from "@/features/owner/selectors/owner-reservation-selectors";
import type { OwnerReservation } from "@/features/owner/types";
import { ReservationStatus, VisitStatus } from "@/features/reservations/types";

function createFixture(
  overrides: Partial<OwnerReservation> = {},
): OwnerReservation {
  return {
    id: "res-002",
    time: "18:00",
    guestName: "Kim Minji",
    initials: "KM",
    date: "2026-08-10",
    table: "Table A-12",
    partySize: 4,
    reservationStatus: ReservationStatus.Confirmed,
    visitStatus: VisitStatus.Expected,
    tier: "vip",
    preOrder: true,
    phone: "090 555 1800",
    reference: "SHK-0720-1800",
    visits: 7,
    points: 420,
    ...overrides,
  };
}

describe("owner reservation selectors", () => {
  it("lists pending requests of every day from today, nearest first", () => {
    const pending = { reservationStatus: ReservationStatus.Pending };
    const reservations = [
      createFixture({ ...pending, id: "later", date: "2026-08-12" }),
      createFixture({ ...pending, id: "today", date: "2026-08-10" }),
      createFixture({ ...pending, id: "past", date: "2026-08-09" }),
      createFixture({ id: "confirmed", date: "2026-08-10" }),
    ];
    expect(selectOwnerPendingFrom(reservations, "2026-08-10").map(({ id }) => id)).toEqual(["today", "later"]);
  });

  it("alerts only on guest cancellations of the last 24 hours for upcoming slots", () => {
    const cancelled = { reservationStatus: ReservationStatus.Cancelled };
    const now = new Date("2026-08-10T12:00:00+07:00");
    const reservations = [
      createFixture({ ...cancelled, id: "recent", cancelledByCustomerAt: "2026-08-10T04:00:00Z" }),
      createFixture({ ...cancelled, id: "old", cancelledByCustomerAt: "2026-08-09T04:00:00Z" }),
      createFixture({ ...cancelled, id: "slot-passed", time: "11:00", cancelledByCustomerAt: "2026-08-10T01:00:00Z" }),
      createFixture({ ...cancelled, id: "by-restaurant" }),
    ];
    expect(selectRecentCustomerCancellations(reservations, now).map(({ id }) => id)).toEqual(["recent"]);
  });

  it("lists only that day's guests who can still check in, earliest first", () => {
    const late = createFixture({ id: "late", time: "19:30" });
    const early = createFixture({ id: "early", time: "11:00" });
    const arrived = createFixture({ id: "arrived", visitStatus: VisitStatus.Arrived });
    const pending = createFixture({ id: "pending", reservationStatus: ReservationStatus.Pending });
    const tomorrow = createFixture({ id: "tomorrow", date: "2026-08-11" });

    expect(
      selectOwnerArrivalsForDay([late, arrived, pending, tomorrow, early], "2026-08-10")
        .map((reservation) => reservation.id),
    ).toEqual(["early", "late"]);
  });

  it("uses visit status after a guest has arrived", () => {
    const reservation = createFixture({ visitStatus: VisitStatus.Seated });
    expect(getOwnerReservationDisplayStatus(reservation)).toBe(
      VisitStatus.Seated,
    );
  });

  it("matches guest attributes and counts them", () => {
    const reservation = createFixture();
    expect(
      matchesOwnerReservationGuestFilters(reservation, [
        "vip",
        "pre-order",
        "large-party",
      ]),
    ).toBe(true);
    expect(countOwnerReservationGuestFilter([reservation], "vip")).toBe(1);
  });

  it("searches normalized guest, reference and phone values", () => {
    const reservation = createFixture();
    expect(matchesOwnerReservationSearch(reservation, "kim minji")).toBe(true);
    expect(matchesOwnerReservationSearch(reservation, "0720-1800")).toBe(true);
    expect(matchesOwnerReservationSearch(reservation, "090555")).toBe(true);
    expect(matchesOwnerReservationSearch(reservation, "not found")).toBe(false);
  });

  it("finds a reservation by opaque check-in token", () => {
    const reservation = createFixture({ checkInToken: "opaque-token" });
    expect(
      findOwnerReservationByCheckInToken([reservation], "opaque-token"),
    ).toBe(reservation);
  });

  it("identifies reservations requiring owner action", () => {
    expect(
      isOwnerReservationActionRequired(
        createFixture({ reservationStatus: ReservationStatus.Pending }),
      ),
    ).toBe(true);
    expect(
      isOwnerReservationActionRequired(
        createFixture({
          customerResponse: { kind: "declined-alternative" },
        }),
      ),
    ).toBe(true);
  });

  it("identifies active reservations and valid check-in candidates", () => {
    const reservation = createFixture();
    expect(isOwnerReservationActive(reservation)).toBe(true);
    expect(canOwnerReservationCheckIn(reservation)).toBe(true);
    expect(
      canOwnerReservationCheckIn(
        createFixture({ reservationStatus: ReservationStatus.Pending }),
      ),
    ).toBe(false);
    expect(
      canOwnerReservationCheckIn(
        createFixture({ visitStatus: VisitStatus.Arrived }),
      ),
    ).toBe(false);
    expect(
      isOwnerReservationActive(
        createFixture({ reservationStatus: ReservationStatus.Declined }),
      ),
    ).toBe(false);
  });

  it("sorts pending requests first and each group by time", () => {
    const reservations = [
      createFixture({ id: "confirmed-late", time: "19:00" }),
      createFixture({
        id: "pending-late",
        time: "18:30",
        reservationStatus: ReservationStatus.Pending,
      }),
      createFixture({ id: "confirmed-early", time: "17:30" }),
      createFixture({
        id: "pending-early",
        time: "18:00",
        reservationStatus: ReservationStatus.Pending,
      }),
    ];

    expect(
      sortOwnerReservationsPendingFirst(reservations).map(({ id }) => id),
    ).toEqual([
      "pending-early",
      "pending-late",
      "confirmed-early",
      "confirmed-late",
    ]);
  });
});

describe("getAlternativeSearchDates", () => {
  it("searches the requested day and the next while it is upcoming", () => {
    expect(getAlternativeSearchDates("2026-12-05", "2026-12-03")).toEqual(["2026-12-05", "2026-12-06"]);
    expect(getAlternativeSearchDates("2026-12-03", "2026-12-03")).toEqual(["2026-12-03", "2026-12-04"]);
  });

  it("starts at today once the requested day has passed, across a month end", () => {
    expect(getAlternativeSearchDates("2026-10-19", "2026-12-31")).toEqual(["2026-12-31", "2027-01-01"]);
  });
});

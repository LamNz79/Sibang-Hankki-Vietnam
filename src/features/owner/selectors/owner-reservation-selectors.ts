import type { OwnerReservation } from "@/features/owner/types";
import {
  ReservationStatus,
  VisitStatus,
  type ReservationDisplayStatus,
} from "@/features/reservations/types";
import { getRestaurantDateTimeKey } from "@/lib/date-time";

/** Filter values supported by the owner reservation status control. */
export type OwnerReservationFilter = "all" | ReservationDisplayStatus;
/** Guest attributes supported by the owner reservation filter. */
export type OwnerGuestFilter = "vip" | "pre-order" | "large-party";

/**
 * Uses reservation status before arrival and operational visit status afterward.
 */
export function getOwnerReservationDisplayStatus(
  reservation: OwnerReservation,
): ReservationDisplayStatus {
  return reservation.visitStatus === VisitStatus.Expected
    ? reservation.reservationStatus
    : reservation.visitStatus;
}

/** Checks whether a reservation matches the selected owner status filter. */
export function matchesOwnerReservationStatus(
  reservation: OwnerReservation,
  filter: OwnerReservationFilter,
) {
  return (
    filter === "all" || getOwnerReservationDisplayStatus(reservation) === filter
  );
}

/** Checks that a reservation satisfies every selected guest attribute filter. */
export function matchesOwnerReservationGuestFilters(
  reservation: OwnerReservation,
  filters: OwnerGuestFilter[],
) {
  return filters.every((filter) => {
    if (filter === "vip") return reservation.tier === "vip";
    if (filter === "pre-order") return Boolean(reservation.preOrder);
    return reservation.partySize >= 4;
  });
}

/** Counts reservations matching a status filter, including the `all` option. */
export function countOwnerReservationStatus(
  reservations: OwnerReservation[],
  filter: OwnerReservationFilter,
) {
  return reservations.filter((reservation) =>
    matchesOwnerReservationStatus(reservation, filter),
  ).length;
}

/** Counts reservations matching one guest attribute filter. */
export function countOwnerReservationGuestFilter(
  reservations: OwnerReservation[],
  filter: OwnerGuestFilter,
) {
  return reservations.filter((reservation) =>
    matchesOwnerReservationGuestFilters(reservation, [filter]),
  ).length;
}

function normalizeSearchValue(value: string) {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Matches normalized guest name, booking reference, or phone number. */
export function matchesOwnerReservationSearch(
  reservation: OwnerReservation,
  query: string,
) {
  const normalizedQuery = normalizeSearchValue(query);
  if (!normalizedQuery) return true;

  return [reservation.guestName, reservation.reference, reservation.phone]
    .filter((value): value is string => Boolean(value))
    .some((value) => normalizeSearchValue(value).includes(normalizedQuery));
}

/** Finds the reservation represented by an opaque customer check-in token. */
export function findOwnerReservationByCheckInToken(
  reservations: OwnerReservation[],
  token: string,
) {
  return reservations.find(
    (reservation) => reservation.checkInToken === token,
  );
}

/** Identifies requests that currently require a response from restaurant staff. */
export function isOwnerReservationActionRequired(
  reservation: OwnerReservation,
) {
  return (
    reservation.reservationStatus === ReservationStatus.Pending ||
    reservation.customerResponse?.kind === "change-request" ||
    reservation.customerResponse?.kind === "declined-alternative"
  );
}

function bySlot(first: OwnerReservation, second: OwnerReservation) {
  return `${first.date}T${first.time}`.localeCompare(`${second.date}T${second.time}`);
}

/** Requests waiting for an answer from today onwards, nearest first. */
export function selectOwnerPendingFrom(reservations: OwnerReservation[], today: string) {
  return reservations
    .filter((reservation) => reservation.date >= today && isOwnerReservationActionRequired(reservation))
    .sort(bySlot);
}

const CANCELLATION_ALERT_MS = 24 * 60 * 60 * 1000;

/** Upcoming reservations the guest (not the restaurant) cancelled in the last 24 hours. */
export function selectRecentCustomerCancellations(reservations: OwnerReservation[], now: Date) {
  const nowKey = getRestaurantDateTimeKey(now);
  return reservations
    .filter(
      (reservation) =>
        reservation.cancelledByCustomerAt &&
        now.getTime() - Date.parse(reservation.cancelledByCustomerAt) < CANCELLATION_ALERT_MS &&
        `${reservation.date}T${reservation.time}` >= nowKey,
    )
    .sort(bySlot);
}

/** Excludes reservation requests that have already been declined. */
export function isOwnerReservationActive(reservation: OwnerReservation) {
  return ![
    ReservationStatus.Declined,
    ReservationStatus.Expired,
    ReservationStatus.Cancelled,
  ].includes(reservation.reservationStatus);
}

/** Checks whether a confirmed reservation is ready for guest check-in. */
export function canOwnerReservationCheckIn(
  reservation: OwnerReservation,
) {
  return (
    reservation.reservationStatus === ReservationStatus.Confirmed &&
    reservation.visitStatus === VisitStatus.Expected
  );
}

/** Guests still expected on the given restaurant day, earliest first. */
export function selectOwnerArrivalsForDay(
  reservations: OwnerReservation[],
  dateKey: string,
) {
  return reservations
    .filter(
      (reservation) =>
        reservation.date === dateKey && canOwnerReservationCheckIn(reservation),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
}

/** Places pending requests first, then keeps each status group chronological. */
export function sortOwnerReservationsPendingFirst(
  reservations: OwnerReservation[],
) {
  return [...reservations].sort((first, second) => {
    const pendingDifference =
      Number(second.reservationStatus === ReservationStatus.Pending) -
      Number(first.reservationStatus === ReservationStatus.Pending);

    return pendingDifference || first.time.localeCompare(second.time);
  });
}

/**
 * Days to look for another time: the requested day and the next, or today and
 * tomorrow once the requested day has passed (a past date has no availability).
 */
export function getAlternativeSearchDates(requestedDate: string, today: string) {
  const start = requestedDate < today ? today : requestedDate;
  const next = new Date(`${start}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return [start, next.toISOString().slice(0, 10)];
}

export type BookingPrefillParams = {
  date?: string;
  time?: string;
  guests?: string;
};

export type BookingPrefill = {
  date?: string;
  time?: string;
  guests?: number;
};

/**
 * Reads date/time/guests from the booking URL, dropping anything outside the
 * booking window or party-size policy. Slot validity is still checked against
 * live availability before submit.
 */
export function parseBookingPrefill(
  params: BookingPrefillParams,
  policy: { minimumPartySize: number; maximumOnlinePartySize: number },
  startDate: string,
  endDate: string,
): BookingPrefill {
  const prefill: BookingPrefill = {};
  // YYYY-MM-DD strings compare correctly as text.
  if (params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) &&
    params.date >= startDate && params.date <= endDate) {
    prefill.date = params.date;
  }
  if (params.time && /^([01]\d|2[0-3]):[0-5]\d$/.test(params.time)) {
    prefill.time = params.time;
  }
  const guests = Number(params.guests);
  if (Number.isInteger(guests) && guests >= policy.minimumPartySize &&
    guests <= policy.maximumOnlinePartySize) {
    prefill.guests = guests;
  }
  return prefill;
}

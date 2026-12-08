import type { WaitlistStatus, WaitlistTicket } from "../domain/waitlist";
import type { WaitlistEntryRecord, WaitlistStatusCode } from "./contract";

const statuses: Record<WaitlistStatusCode, WaitlistStatus> = {
  WAITING: "waiting",
  CALLED: "called",
  SEATED: "closed",
  CANCELLED: "closed",
  NO_SHOW: "closed",
};

/** API record -> customer ticket. */
export function mapWaitlistEntryRecord(record: WaitlistEntryRecord): WaitlistTicket {
  return {
    id: record.id,
    queueNumber: record.queueNumber,
    partySize: record.partySize,
    restaurantName: record.restaurant.name,
    restaurantSlug: record.restaurant.slug,
    status: statuses[record.status],
    partiesAhead: record.partiesAhead,
  };
}

import type { WaitlistStatus, WaitlistTicket } from "../domain/waitlist";
import type { WaitlistEntryRecord, WaitlistStatusCode } from "./contract";

const statuses: Record<WaitlistStatusCode, WaitlistStatus> = {
  WAITING: "waiting",
  CALLED: "called",
  SEATED: "closed",
  CANCELLED: "closed",
  NO_SHOW: "closed",
};

/** API record -> UI domain model. The only place that knows the wire format. */
export function mapWaitlistEntryRecord(record: WaitlistEntryRecord): WaitlistTicket {
  return {
    id: record.id,
    queueNumber: record.queueNumber,
    partySize: record.partySize,
    restaurantName: record.restaurant.name,
    restaurantSlug: record.restaurant.slug,
    status: statuses[record.status],
  };
}

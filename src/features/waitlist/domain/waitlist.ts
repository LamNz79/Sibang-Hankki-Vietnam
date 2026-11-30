/** "closed" = seated, cancelled or no-show; the ticket is no longer active. */
export type WaitlistStatus = "waiting" | "called" | "closed";

export type WaitlistTicket = {
  id: string;
  queueNumber: string;
  partySize: number;
  restaurantName: string;
  restaurantSlug: string;
  status: WaitlistStatus;
};

export function formatQueueNumber(sequence: number): string {
  return "A-" + String(sequence).padStart(3, "0");
}

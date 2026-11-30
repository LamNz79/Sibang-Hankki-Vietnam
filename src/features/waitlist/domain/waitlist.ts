export type WaitlistStatus = "waiting" | "called";

export type WaitlistTicket = {
  queueNumber: string;
  partySize: number;
  restaurantName: string;
  restaurantSlug: string;
  status: WaitlistStatus;
};

export function callWaitlistTicket(ticket: WaitlistTicket): WaitlistTicket {
  return { ...ticket, status: "called" };
}

export function formatQueueNumber(sequence: number): string {
  return "A-" + String(sequence).padStart(3, "0");
}

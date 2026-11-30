import { describe, expect, it } from "vitest";
import { callWaitlistTicket, formatQueueNumber, type WaitlistTicket } from "./waitlist";

const ticket: WaitlistTicket = {
  queueNumber: "W-042",
  partySize: 2,
  restaurantName: "Anan Saigon",
  restaurantSlug: "anan-saigon",
  status: "waiting",
};

describe("waitlist ticket transitions", () => {
  it("moves a waiting ticket to called without mutating the original", () => {
    const called = callWaitlistTicket(ticket);

    expect(ticket.status).toBe("waiting");
    expect(called.status).toBe("called");
    expect(called.queueNumber).toBe(ticket.queueNumber);
  });

  it("formats queue numbers like A-018", () => {
    expect(formatQueueNumber(18)).toBe("A-018");
    expect(formatQueueNumber(1234)).toBe("A-1234");
  });
});

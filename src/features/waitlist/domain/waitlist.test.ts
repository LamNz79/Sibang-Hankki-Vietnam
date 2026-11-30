import { describe, expect, it } from "vitest";
import { demoWaitlistApi } from "../data/demo-waitlist-api";
import { mapWaitlistEntryRecord } from "../data/waitlist-records";
import { formatQueueNumber } from "./waitlist";

describe("formatQueueNumber", () => {
  it("formats queue numbers like A-018", () => {
    expect(formatQueueNumber(18)).toBe("A-018");
    expect(formatQueueNumber(1234)).toBe("A-1234");
  });
});

describe("waitlist records", () => {
  it("maps wire statuses, closing seated/cancelled/no-show tickets", async () => {
    const record = (await demoWaitlistApi.getMyEntry("demo-called"))!;
    expect(mapWaitlistEntryRecord(record)).toMatchObject({ status: "called", queueNumber: "A-018", restaurantSlug: "anan-saigon" });
    expect(mapWaitlistEntryRecord({ ...record, status: "NO_SHOW" }).status).toBe("closed");
  });

  it("demo registration issues increasing queue numbers", async () => {
    const first = await demoWaitlistApi.register("anan-saigon", { idempotencyKey: "k1", partySize: 2, method: "PHONE", phone: "0901234567" });
    const second = await demoWaitlistApi.register("anan-saigon", { idempotencyKey: "k2", partySize: 3, method: "MEMBER_QR", memberToken: "t" });
    expect(first.queueNumber).toBe("A-018");
    expect(second.queueNumber).toBe("A-019");
    expect(await demoWaitlistApi.getMyEntry("k2")).toMatchObject({ status: "WAITING", partySize: 3 });
  });
});

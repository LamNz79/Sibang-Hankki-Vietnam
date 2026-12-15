import { describe, expect, it } from "vitest";
import type { AdminCommunityPostRecord } from "../data/contract";
import { ApiError } from "@/lib/api/client";
import { communityErrorCode } from "../data/community-api";
import { emptyPostForm, formToCommand, postAction, postState, postToForm, withStatus, type PostForm } from "./posts";

const now = Date.parse("2026-12-15T05:00:00Z");
const restaurant = { id: "r1", slug: "anan-saigon", name: "Anan" };
const post = (patch: Partial<AdminCommunityPostRecord> = {}): AdminCommunityPostRecord => ({
  id: "p", restaurant, type: "NEWS", status: "PUBLISHED", title: "T", body: "B", imageUrl: null,
  action: "NONE", coupon: null, publishAt: "2026-12-14T05:00:00.000Z", updatedAt: "2026-12-14T05:00:00.000Z", ...patch,
});
const form = (patch: Partial<PostForm> = {}): PostForm => ({ ...emptyPostForm, restaurant, title: "T", body: "B", ...patch });

describe("postState", () => {
  it("derives scheduled and live from the publish date", () => {
    expect(postState(post(), now)).toBe("live");
    expect(postState(post({ publishAt: "2026-12-16T05:00:00Z" }), now)).toBe("scheduled");
    expect(postState(post({ status: "DRAFT", publishAt: null }), now)).toBe("draft");
    expect(postState(post({ status: "HIDDEN" }), now)).toBe("hidden");
  });
});

describe("communityErrorCode", () => {
  it("reads only COMMUNITY_ codes", () => {
    expect(communityErrorCode(new ApiError(409, "", { code: "COMMUNITY_POST_STATE" }))).toBe("COMMUNITY_POST_STATE");
    expect(communityErrorCode(new ApiError(500, "", { code: "OTHER" }))).toBeNull();
    expect(communityErrorCode(new Error("x"))).toBeNull();
  });
});

describe("postAction", () => {
  it("drops the button once the coupon has expired", () => {
    const coupon = { id: "c", title: "C", validUntil: new Date(now).toISOString() };
    expect(postAction({ action: "COUPON", coupon }, now)).toBeNull();
    expect(postAction({ action: "COUPON", coupon }, now - 1)).toBe("COUPON");
    expect(postAction({ action: "MENU", coupon: null }, now)).toBe("MENU");
  });
});

describe("formToCommand", () => {
  it("reads the scheduled time as Vietnam time and round-trips it", () => {
    const command = formToCommand(form({ timing: "schedule", scheduledAt: "2026-12-16 09:30:00" }), null, now);
    expect(command).toMatchObject({ status: "PUBLISHED", publishAt: "2026-12-16T02:30:00.000Z" });
    expect(postToForm(post({ publishAt: command!.publishAt }), now)).toMatchObject({ timing: "schedule", scheduledAt: "2026-12-16 09:30" });
  });

  it("rejects a past schedule, a missing coupon and blank text", () => {
    expect(formToCommand(form({ timing: "schedule", scheduledAt: "2026-12-15 11:59:00" }), null, now)).toBeNull();
    expect(formToCommand(form({ action: "COUPON" }), null, now)).toBeNull();
    expect(formToCommand(form({ body: "  " }), null, now)).toBeNull();
  });

  it("leaves the publish date to the server and keeps a hidden post hidden", () => {
    const live = post();
    expect(formToCommand(postToForm(live, now), live, now)).toMatchObject({ status: "PUBLISHED", publishAt: null });
    const hidden = post({ status: "HIDDEN" });
    expect(formToCommand(postToForm(hidden, now), hidden, now)?.status).toBe("HIDDEN");
  });

  it("hides and shows a post with its coupon and date unchanged", () => {
    const coupon = { id: "c", title: "C", validUntil: "2026-12-01T00:00:00Z" };
    expect(withStatus(post({ action: "COUPON", coupon }), "HIDDEN")).toMatchObject({
      restaurantId: "r1", status: "HIDDEN", couponRuleId: "c", publishAt: "2026-12-14T05:00:00.000Z",
    });
  });
});

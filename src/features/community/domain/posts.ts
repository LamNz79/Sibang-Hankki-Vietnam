import { getRestaurantDateTimeKey } from "@/lib/date-time";
import type {
  AdminCommunityPostRecord,
  CommunityPostActionCode,
  CommunityPostCommand,
  CommunityPostCoupon,
  CommunityPostRecord,
  CommunityPostTypeCode,
} from "../data/contract";

export type PostState = "draft" | "scheduled" | "live" | "hidden";

export function postState(post: Pick<AdminCommunityPostRecord, "status" | "publishAt">, now: number): PostState {
  if (post.status === "HIDDEN") return "hidden";
  if (post.status === "DRAFT" || !post.publishAt) return "draft";
  return Date.parse(post.publishAt) > now ? "scheduled" : "live";
}

/** The button to show: an expired coupon gets none. */
export function postAction(post: Pick<CommunityPostRecord, "action" | "coupon">, now: number): "MENU" | "COUPON" | null {
  if (post.action === "MENU") return "MENU";
  if (post.action === "COUPON" && post.coupon && Date.parse(post.coupon.validUntil) > now) return "COUPON";
  return null;
}

export type PostForm = {
  restaurant: AdminCommunityPostRecord["restaurant"] | null;
  type: CommunityPostTypeCode;
  title: string;
  body: string;
  imageUrl: string;
  action: CommunityPostActionCode;
  coupon: CommunityPostCoupon | null;
  timing: "draft" | "now" | "schedule";
  /** Restaurant-local "YYYY-MM-DD HH:mm[:ss]" */
  scheduledAt: string | null;
};

export const emptyPostForm: PostForm = {
  restaurant: null, type: "NEWS", title: "", body: "", imageUrl: "", action: "NONE", coupon: null, timing: "draft", scheduledAt: null,
};

export function postToForm(post: AdminCommunityPostRecord, now: number): PostForm {
  const { restaurant, type, title, body, action, coupon, publishAt } = post;
  const scheduled = publishAt !== null && Date.parse(publishAt) > now;
  return {
    restaurant, type, title, body, action, coupon,
    imageUrl: post.imageUrl ?? "",
    timing: post.status === "DRAFT" ? "draft" : scheduled ? "schedule" : "now",
    scheduledAt: scheduled ? getRestaurantDateTimeKey(new Date(publishAt)).replace("T", " ") : null,
  };
}

/** Vietnam is a fixed UTC+7. */
export const scheduledInstant = (local: string) => new Date(`${local.replace(" ", "T")}+07:00`).toISOString();

/** The same post with another status, for hiding it and showing it again. */
export function withStatus(post: AdminCommunityPostRecord, status: "PUBLISHED" | "HIDDEN"): CommunityPostCommand {
  const { restaurant, type, title, body, imageUrl, action, coupon, publishAt } = post;
  return { restaurantId: restaurant.id, type, status, title, body, imageUrl, action, couponRuleId: coupon?.id ?? null, publishAt };
}

/** null while the form is incomplete or scheduled in the past; the server still validates every field. */
export function formToCommand(form: PostForm, post: AdminCommunityPostRecord | null, now: number): CommunityPostCommand | null {
  if (!form.restaurant || !form.title.trim() || !form.body.trim()) return null;
  if (form.action === "COUPON" && !form.coupon) return null;
  const content = {
    restaurantId: form.restaurant.id,
    type: form.type,
    title: form.title.trim(),
    body: form.body.trim(),
    imageUrl: form.imageUrl.trim() || null,
    action: form.action,
    couponRuleId: form.action === "COUPON" && form.coupon ? form.coupon.id : null,
  };
  // Editing a hidden post must not put it back in front of guests.
  if (post?.status === "HIDDEN") return { ...content, status: "HIDDEN", publishAt: post.publishAt };
  if (form.timing === "draft") return { ...content, status: "DRAFT", publishAt: null };
  if (form.timing === "now") return { ...content, status: "PUBLISHED", publishAt: null };
  if (!form.scheduledAt) return null;
  const publishAt = scheduledInstant(form.scheduledAt);
  return Date.parse(publishAt) > now ? { ...content, status: "PUBLISHED", publishAt } : null;
}

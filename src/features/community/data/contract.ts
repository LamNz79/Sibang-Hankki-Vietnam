/**
 * Community V1 contract: restaurant news and offers (spec V4 p.09, backend migration V29, table community_posts).
 *
 * Only System Admin writes posts, so there is no review step. "Scheduled" is not a status: it is a
 * PUBLISHED post whose publishAt is still ahead. Following a restaurant is the existing customer favorite.
 */

export type CommunityPostTypeCode = "NEWS" | "OFFER";
export type CommunityPostStatusCode = "DRAFT" | "PUBLISHED" | "HIDDEN";
/** The one button under a post. */
export type CommunityPostActionCode = "NONE" | "MENU" | "COUPON";

export type CommunityPostCoupon = {
  /** coupon_rules.id */
  id: string;
  title: string;
  /** exclusive */
  validUntil: string;
};

type CommunityPostContent = {
  type: CommunityPostTypeCode;
  title: string;
  /** Plain text; line breaks are kept. */
  body: string;
  imageUrl: string | null;
  action: CommunityPostActionCode;
  /** Null unless action is COUPON. Guests also get null once the coupon is no longer available. */
  coupon: CommunityPostCoupon | null;
};

/** GET /api/restaurants/{slug}/posts: live posts only, newest first. Never drafts, hidden or scheduled ones. */
export type CommunityPostRecord = CommunityPostContent & { id: string; publishAt: string };

/** GET /api/admin/community/posts */
export type AdminCommunityPostRecord = CommunityPostContent & {
  id: string;
  restaurant: { id: string; slug: string; name: string };
  status: CommunityPostStatusCode;
  /** null until first published or scheduled */
  publishAt: string | null;
  updatedAt: string;
};

/** POST and PUT body; PUT replaces the whole post. */
export type CommunityPostCommand = Omit<CommunityPostContent, "coupon"> & {
  /** cannot change after the post is created */
  restaurantId: string;
  status: CommunityPostStatusCode;
  couponRuleId: string | null;
  /** null publishes now. The server keeps the date of a post that is already live, and ignores this for DRAFT and HIDDEN. */
  publishAt: string | null;
};

export type CommunityErrorCode =
  | "COMMUNITY_INVALID_REQUEST"
  | "COMMUNITY_POST_NOT_FOUND"
  | "COMMUNITY_RESTAURANT_NOT_FOUND"
  | "COMMUNITY_POST_STATE"
  | "COMMUNITY_COUPON_NOT_AVAILABLE";

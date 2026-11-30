import type { CouponApi } from "./contract";
import { demoCouponApi } from "./demo-coupon-api";

// shortcut: prototype uses the in-browser demo; when the backend ships, implement CouponApi with
// apiFetch + proposedCouponEndpoints (see features/reservations/data for the pattern) and swap it here.
export const couponApi: CouponApi = demoCouponApi;

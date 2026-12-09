import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { CouponRecord } from "./contract";
import { couponErrorCode } from "./coupon-api";
import { mapCouponRecord } from "./coupon-records";

const base: CouponRecord = {
  id: "c1",
  ruleId: "r1",
  fundedBy: "PLATFORM",
  status: "APPLIED",
  title: "15% off",
  description: null,
  discountType: "PERCENT",
  discountValue: 15,
  maxDiscount: 100_000,
  minSpend: null,
  restaurant: null,
  reservationId: "res-1",
  validFrom: "2026-12-01T00:00:00Z",
  validUntil: "2026-12-31T17:00:00Z",
  issuedAt: "2026-12-02T09:00:00Z",
  usedAt: null,
};

describe("mapCouponRecord", () => {
  it("maps a platform percent coupon", () => {
    expect(mapCouponRecord(base)).toMatchObject({
      fundedBy: "platform",
      status: "applied",
      discount: { type: "percent", value: 15, max: 100_000 },
      minSpend: undefined,
      restaurantSlug: undefined,
      reservationId: "res-1",
    });
  });

  it("maps a restaurant amount coupon", () => {
    const coupon = mapCouponRecord({
      ...base,
      fundedBy: "RESTAURANT",
      status: "AVAILABLE",
      discountType: "AMOUNT",
      discountValue: 100_000,
      maxDiscount: null,
      minSpend: 500_000,
      reservationId: null,
      restaurant: { id: "x", slug: "anan-saigon", name: "Anan Saigon" },
    });
    expect(coupon).toMatchObject({
      fundedBy: "restaurant",
      discount: { type: "amount", value: 100_000 },
      restaurantSlug: "anan-saigon",
      minSpend: 500_000,
      reservationId: undefined,
    });
  });
});

describe("couponErrorCode", () => {
  it("reads COUPON_* codes and ignores everything else", () => {
    expect(couponErrorCode(new ApiError(409, "x", { code: "COUPON_SOLD_OUT" }))).toBe("COUPON_SOLD_OUT");
    expect(couponErrorCode(new ApiError(409, "x", { code: "WAITLIST_DISABLED" }))).toBeNull();
    expect(couponErrorCode(new Error("x"))).toBeNull();
  });
});

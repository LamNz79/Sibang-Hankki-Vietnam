import { describe, expect, it } from "vitest";
import type { CouponRecord } from "./contract";
import { mapCouponRecord } from "./coupon-records";
import { demoCouponApi } from "./demo-coupon-api";

const base: CouponRecord = {
  id: "c1",
  ruleId: "r1",
  kind: "SHOP",
  scope: "SHOP",
  status: "EXPIRED",
  title: "15% off",
  description: null,
  discountType: "PERCENT",
  discountValue: 15,
  maxDiscount: 100_000,
  minSpend: null,
  restaurant: null,
  validFrom: null,
  validUntil: "2026-10-31T23:59:59+07:00",
  issuedAt: "2026-09-15T09:00:00+07:00",
  usedAt: null,
};

describe("mapCouponRecord", () => {
  it("maps wire enums and nullable fields to the UI model", () => {
    expect(mapCouponRecord(base)).toMatchObject({
      kind: "shop",
      scope: "shop",
      status: "expired",
      discount: { type: "percent", value: 15, max: 100_000 },
      minSpend: undefined,
      restaurantSlug: undefined,
    });
  });

  it("maps a restaurant amount coupon", () => {
    const coupon = mapCouponRecord({
      ...base,
      kind: "RESTAURANT",
      scope: "RESTAURANT",
      status: "AVAILABLE",
      discountType: "AMOUNT",
      discountValue: 100_000,
      maxDiscount: null,
      minSpend: 500_000,
      restaurant: { id: "x", slug: "anan-saigon", name: "Anan Saigon" },
    });
    expect(coupon).toMatchObject({ discount: { type: "amount", value: 100_000 }, restaurantSlug: "anan-saigon", minSpend: 500_000 });
  });
});

describe("demoCouponApi", () => {
  it("returns localized titles and server-style eligibility codes", async () => {
    const [first] = await demoCouponApi.listMyCoupons({ locale: "vi" });
    expect(first.title).toBe("Giảm 100.000 ₫");

    const checks = await demoCouponApi.checkEligibility({ restaurantSlug: "anan-saigon", subtotal: 700_000 }, { locale: "en" });
    expect(checks.find((check) => check.couponId === "restaurant100k")).toMatchObject({ eligible: true, discountAmount: 100_000 });
    expect(checks.find((check) => check.couponId === "shopFirstOrder")).toMatchObject({ eligible: false, reason: "SHOP_ONLY" });
  });
});

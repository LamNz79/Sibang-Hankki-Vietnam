import { describe, expect, it } from "vitest";
import { couponDiscountAmount, couponIneligibleReason, type Coupon } from "./coupons";

const restaurantCoupon: Coupon = {
  id: "r",
  ruleId: "rule-r",
  fundedBy: "restaurant",
  status: "available",
  title: "t",
  description: null,
  discount: { type: "amount", value: 100_000 },
  restaurantSlug: "anan-saigon",
  minSpend: 500_000,
  validFrom: "2026-12-01T00:00:00+07:00",
  validUntil: "2027-01-01T00:00:00+07:00",
};

const platformCoupon: Coupon = { ...restaurantCoupon, id: "p", fundedBy: "platform", restaurantSlug: undefined };

describe("coupon eligibility", () => {
  const booking = { restaurantSlug: "anan-saigon", startsAt: "2026-12-20T19:00:00+07:00" };

  it("accepts a matching restaurant coupon and a platform coupon anywhere", () => {
    expect(couponIneligibleReason(restaurantCoupon, booking)).toBeNull();
    expect(couponIneligibleReason(platformCoupon, { ...booking, restaurantSlug: "other" })).toBeNull();
  });

  it("rejects other-restaurant, unavailable and out-of-window coupons", () => {
    expect(couponIneligibleReason(restaurantCoupon, { ...booking, restaurantSlug: "other" })).toBe("otherRestaurant");
    expect(couponIneligibleReason({ ...restaurantCoupon, status: "applied" }, booking)).toBe("notAvailable");
    expect(couponIneligibleReason(restaurantCoupon, { ...booking, startsAt: "2026-11-30T23:59:00+07:00" })).toBe(
      "outsideValidity",
    );
    // validUntil is exclusive
    expect(couponIneligibleReason(restaurantCoupon, { ...booking, startsAt: "2027-01-01T00:00:00+07:00" })).toBe(
      "outsideValidity",
    );
  });
});

describe("coupon discount (mirrors the server)", () => {
  it("applies fixed amounts without exceeding the bill", () => {
    expect(couponDiscountAmount({ type: "amount", value: 100_000 }, 700_000)).toBe(100_000);
    expect(couponDiscountAmount({ type: "amount", value: 100_000 }, 80_000)).toBe(80_000);
  });

  it("floors percent discounts and caps them at the maximum", () => {
    expect(couponDiscountAmount({ type: "percent", value: 10, max: 50_000 }, 300_005)).toBe(30_000);
    expect(couponDiscountAmount({ type: "percent", value: 10, max: 50_000 }, 900_000)).toBe(50_000);
    expect(couponDiscountAmount({ type: "percent", value: 15 }, 1_000_000)).toBe(150_000);
  });
});

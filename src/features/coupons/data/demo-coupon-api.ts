/**
 * PROTOTYPE ONLY. In-browser stand-in for the coupon backend, returning the shapes in ./contract.
 * Delete this file when the real CouponApi is wired in ./coupon-api.ts.
 */
import { couponDiscountAmount, couponIneligibleReason } from "../domain/coupons";
import type { CouponApi, CouponIneligibleReasonCode, CouponRecord } from "./contract";
import { ineligibleReasons, mapCouponRecord } from "./coupon-records";

type Locale = "vi" | "en" | "ko";
type Text = Record<Locale, string>;

const anan = { id: "00000000-0000-0000-0000-00000000a001", slug: "anan-saigon", name: "Anan Saigon" };

const demo: (Omit<CouponRecord, "title" | "description"> & { title: Text; description: Text })[] = [
  {
    id: "restaurant100k", ruleId: "rule-restaurant100k", kind: "RESTAURANT", scope: "RESTAURANT", status: "AVAILABLE",
    title: { en: "VND 100,000 off", vi: "Giảm 100.000 ₫", ko: "100,000동 할인" },
    description: {
      en: "A thank-you discount for your next dinner at Anan Saigon.",
      vi: "Ưu đãi cảm ơn cho bữa tối tiếp theo của bạn tại Anan Saigon.",
      ko: "Anan Saigon에서의 다음 식사를 위한 감사 할인입니다.",
    },
    discountType: "AMOUNT", discountValue: 100_000, maxDiscount: null, minSpend: 500_000, restaurant: anan,
    validFrom: null, validUntil: "2026-11-30T23:59:59+07:00", issuedAt: "2026-11-01T09:00:00+07:00", usedAt: null,
  },
  {
    id: "birthdayDessert", ruleId: "rule-birthday", kind: "BIRTHDAY", scope: "RESTAURANT", status: "AVAILABLE",
    title: { en: "A dessert on us", vi: "Tặng bạn một món tráng miệng", ko: "디저트를 선물해 드려요" },
    description: {
      en: "A complimentary dessert for your birthday visit.",
      vi: "Một món tráng miệng miễn phí cho lần ghé quán dịp sinh nhật.",
      ko: "생일 방문 시 디저트를 무료로 드립니다.",
    },
    discountType: "ITEM", discountValue: null, maxDiscount: null, minSpend: 300_000, restaurant: null,
    validFrom: "2026-11-25T00:00:00+07:00", validUntil: "2026-12-01T23:59:59+07:00",
    issuedAt: "2026-11-25T00:00:00+07:00", usedAt: null,
  },
  {
    id: "shopFirstOrder", ruleId: "rule-shop-first", kind: "SHOP", scope: "SHOP", status: "AVAILABLE",
    title: { en: "10% off your first order", vi: "Giảm 10% đơn đầu tiên", ko: "첫 주문 10% 할인" },
    description: {
      en: "Welcome to the Shop. Enjoy 10% off your first purchase.",
      vi: "Chào mừng bạn đến Shop. Giảm 10% cho lần mua đầu tiên.",
      ko: "샵에 오신 것을 환영합니다. 첫 구매 10% 할인.",
    },
    discountType: "PERCENT", discountValue: 10, maxDiscount: 50_000, minSpend: null, restaurant: null,
    validFrom: null, validUntil: "2026-12-31T23:59:59+07:00", issuedAt: "2026-11-10T09:00:00+07:00", usedAt: null,
  },
  {
    id: "restaurant50kUsed", ruleId: "rule-restaurant50k", kind: "RESTAURANT", scope: "RESTAURANT", status: "USED",
    title: { en: "VND 50,000 off", vi: "Giảm 50.000 ₫", ko: "50,000동 할인" },
    description: {
      en: "A discount for a dinner at Anan Saigon.",
      vi: "Ưu đãi cho bữa ăn tại Anan Saigon.",
      ko: "Anan Saigon 식사 할인입니다.",
    },
    discountType: "AMOUNT", discountValue: 50_000, maxDiscount: null, minSpend: 300_000, restaurant: anan,
    validFrom: null, validUntil: "2026-11-15T23:59:59+07:00", issuedAt: "2026-10-20T09:00:00+07:00",
    usedAt: "2026-11-08T20:10:00+07:00",
  },
  {
    id: "shopAutumnExpired", ruleId: "rule-shop-autumn", kind: "SHOP", scope: "SHOP", status: "EXPIRED",
    title: { en: "15% off autumn picks", vi: "Giảm 15% sản phẩm mùa thu", ko: "가을 상품 15% 할인" },
    description: {
      en: "Seasonal savings on autumn Shop picks.",
      vi: "Ưu đãi theo mùa cho các sản phẩm mùa thu ở Shop.",
      ko: "샵 가을 상품 시즌 할인입니다.",
    },
    discountType: "PERCENT", discountValue: 15, maxDiscount: 100_000, minSpend: null, restaurant: null,
    validFrom: null, validUntil: "2026-10-31T23:59:59+07:00", issuedAt: "2026-09-15T09:00:00+07:00", usedAt: null,
  },
];

const pick = (text: Text, locale: string) => text[(locale in text ? locale : "en") as Locale];

function records(locale: string): CouponRecord[] {
  return demo.map((item) => ({ ...item, title: pick(item.title, locale), description: pick(item.description, locale) }));
}

const reasonCodes = Object.fromEntries(
  Object.entries(ineligibleReasons).map(([code, reason]) => [reason, code]),
) as Record<string, CouponIneligibleReasonCode>;

export const demoCouponApi: CouponApi = {
  async listMyCoupons({ locale }) {
    return records(locale);
  },
  async getMyCoupon(id, { locale }) {
    return records(locale).find((record) => record.id === id) ?? null;
  },
  // Mirrors what the server must do; the real check must run server-side.
  async checkEligibility(request, { locale }) {
    return records(locale).map((record) => {
      const coupon = mapCouponRecord(record);
      const reason = couponIneligibleReason(coupon, request);
      return {
        couponId: record.id,
        eligible: reason === null,
        reason: reason ? reasonCodes[reason] : null,
        discountAmount: reason ? 0 : couponDiscountAmount(coupon, request.subtotal),
      };
    });
  },
  async applyToReservation(reservationId, couponId) {
    return { reservationId, couponId, discountAmount: 0 };
  },
};

/** PROTOTYPE ONLY: the booking the apply screen pretends the customer is making. */
export const demoReservationDraft = {
  reservationId: "demo-reservation",
  restaurantSlug: anan.slug,
  restaurantName: anan.name,
  startsAt: "2026-11-28T19:30:00+07:00",
  partySize: 2,
  menu: [{ name: "Dim sum set", quantity: 2, price: 350_000 }],
};

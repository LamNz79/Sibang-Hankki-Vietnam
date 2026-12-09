import { describe, expect, it } from "vitest";
import type { CouponRuleRecord } from "../data/contract";
import { emptyRuleForm, formToCommand, ruleToForm } from "./coupon-rule-form";

describe("coupon rule form", () => {
  const form = {
    ...emptyRuleForm,
    title: " 50k off ",
    discountValue: 50_000,
    maxDiscount: 10 as const,
    firstDay: "2026-12-01",
    lastDay: "2026-12-31",
  };

  it("turns inclusive local days into an exclusive +07:00 window", () => {
    expect(formToCommand(form)).toEqual({
      title: "50k off",
      description: null,
      discountType: "AMOUNT",
      discountValue: 50_000,
      maxDiscount: null, // only for PERCENT
      minSpend: null,
      validFrom: "2026-12-01T00:00:00+07:00",
      validUntil: "2027-01-01T00:00:00+07:00",
      issueLimit: null,
      budget: null,
      active: true,
    });
  });

  it("rejects incomplete or impossible forms", () => {
    expect(formToCommand({ ...form, title: " " })).toBeNull();
    expect(formToCommand({ ...form, lastDay: "2026-11-30" })).toBeNull();
    expect(formToCommand({ ...form, discountType: "PERCENT", discountValue: 120 })).toBeNull();
  });

  it("round-trips a rule from the server", () => {
    const rule = {
      ...formToCommand(form)!,
      validFrom: "2026-11-30T17:00:00Z",
      validUntil: "2026-12-31T17:00:00Z",
    } as CouponRuleRecord;
    expect(ruleToForm(rule)).toMatchObject({ firstDay: "2026-12-01", lastDay: "2026-12-31", maxDiscount: "" });
  });
});

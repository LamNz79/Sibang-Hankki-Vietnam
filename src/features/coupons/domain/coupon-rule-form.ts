import type { CouponRuleCommand, CouponRuleRecord } from "../data/contract";

/** Editable rule form. Dates are restaurant-local calendar days (YYYY-MM-DD), both inclusive. */
export type CouponRuleForm = {
  title: string;
  description: string;
  discountType: "AMOUNT" | "PERCENT";
  discountValue: number | "";
  maxDiscount: number | "";
  minSpend: number | "";
  firstDay: string | null;
  lastDay: string | null;
  issueLimit: number | "";
  budget: number | "";
  active: boolean;
};

const DAY_MS = 86_400_000;
const localDay = (iso: string) =>
  new Date(Date.parse(iso) + 7 * 3_600_000).toISOString().slice(0, 10); // Vietnam is a fixed UTC+7
const startOfDay = (day: string) => `${day}T00:00:00+07:00`;
const orNull = (value: number | "") => (value === "" ? null : value);

export const emptyRuleForm: CouponRuleForm = {
  title: "",
  description: "",
  discountType: "AMOUNT",
  discountValue: "",
  maxDiscount: "",
  minSpend: "",
  firstDay: null,
  lastDay: null,
  issueLimit: "",
  budget: "",
  active: true,
};

export function ruleToForm(rule: CouponRuleRecord): CouponRuleForm {
  return {
    title: rule.title,
    description: rule.description ?? "",
    discountType: rule.discountType,
    discountValue: rule.discountValue,
    maxDiscount: rule.maxDiscount ?? "",
    minSpend: rule.minSpend ?? "",
    firstDay: localDay(rule.validFrom),
    // validUntil is exclusive: the last day is the one before it.
    lastDay: localDay(new Date(Date.parse(rule.validUntil) - DAY_MS).toISOString()),
    issueLimit: rule.issueLimit ?? "",
    budget: rule.budget ?? "",
    active: rule.active,
  };
}

/** null while the form is incomplete; the server still validates every field. */
export function formToCommand(form: CouponRuleForm): CouponRuleCommand | null {
  if (!form.title.trim() || form.discountValue === "" || !form.firstDay || !form.lastDay) return null;
  if (form.discountType === "PERCENT" && (form.discountValue < 1 || form.discountValue > 100)) return null;
  if (form.lastDay < form.firstDay) return null;
  const dayAfterLast = new Date(Date.parse(`${form.lastDay}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10);
  return {
    title: form.title.trim(),
    description: form.description.trim() || null,
    discountType: form.discountType,
    discountValue: form.discountValue,
    maxDiscount: form.discountType === "PERCENT" ? orNull(form.maxDiscount) : null,
    minSpend: orNull(form.minSpend),
    validFrom: startOfDay(form.firstDay),
    validUntil: startOfDay(dayAfterLast),
    issueLimit: orNull(form.issueLimit),
    budget: orNull(form.budget),
    active: form.active,
  };
}

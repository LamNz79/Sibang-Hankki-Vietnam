"use client";

import { useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Modal,
  NumberInput,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { DatePickerInput } from "@mantine/dates";
import { notifications } from "@mantine/notifications";
import { IconPlus } from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import { uiColors } from "@/theme";
import type { CouponRuleRecord } from "../data/contract";
import { couponErrorCode } from "../data/coupon-api";
import { mapDiscount } from "../data/coupon-records";
import { emptyRuleForm, formToCommand, ruleToForm, type CouponRuleForm } from "../domain/coupon-rule-form";
import { useCouponRules, useSaveCouponRule, type CouponRuleScope } from "../hooks/use-coupons";
import { useCouponFormat } from "./coupon-format";

type Editor = { rule: CouponRuleRecord | null; form: CouponRuleForm };

/**
 * Coupon rules list + create/edit modal. Owners manage their restaurant's coupons, System Admin the
 * Sibang-funded ones (which add a budget). Rules are deactivated, never deleted.
 */
export function CouponRulesScreen({ scope }: { scope: CouponRuleScope }) {
  const f = useCouponFormat();
  const t = useTranslations("Coupons.rules");
  const rules = useCouponRules(scope);
  const save = useSaveCouponRule(scope);
  const [editor, setEditor] = useState<Editor | null>(null);
  const command = editor ? formToCommand(editor.form) : null;
  const set = (patch: Partial<CouponRuleForm>) =>
    setEditor((current) => (current ? { ...current, form: { ...current.form, ...patch } } : current));
  const errorCode = save.isError ? couponErrorCode(save.error) : null;

  const open = (rule: CouponRuleRecord | null) => {
    save.reset();
    setEditor({ rule, form: rule ? ruleToForm(rule) : emptyRuleForm });
  };
  const submit = () =>
    editor &&
    command &&
    save.mutate(
      { id: editor.rule?.id ?? null, command },
      {
        onSuccess: () => {
          setEditor(null);
          notifications.show({ color: "teal", message: t("saved") });
        },
      },
    );

  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start" wrap="nowrap">
        <Text size="sm" c={uiColors.textSecondary}>{t(`intro.${scope}`)}</Text>
        <Button leftSection={<IconPlus size={17} />} onClick={() => open(null)} style={{ flexShrink: 0 }}>
          {t("create")}
        </Button>
      </Group>

      {rules.isPending ? (
        <Group justify="center" py="xl"><Loader /></Group>
      ) : rules.isError ? (
        <Alert color="red">{t("loadError")}</Alert>
      ) : rules.data.length === 0 ? (
        <Text ta="center" c={uiColors.textSecondary} py="lg">{t("empty")}</Text>
      ) : (
        rules.data.map((rule) => {
          const discount = mapDiscount(rule);
          // "now" is when the list was fetched, which keeps render pure.
          const now = rules.dataUpdatedAt;
          const state = !rule.active
            ? "inactive"
            : Date.parse(rule.validUntil) <= now
              ? "ended"
              : Date.parse(rule.validFrom) > now
                ? "scheduled"
                : "active";
          return (
            <Card key={rule.id} radius="lg" p="md" withBorder style={{ opacity: rule.active ? 1 : 0.65 }}>
              <Stack gap={6}>
                <Group justify="space-between" wrap="nowrap" align="flex-start">
                  <Stack gap={2} style={{ minWidth: 0 }}>
                    <Text fw={800}>{rule.title}</Text>
                    <Text size="sm">{[f.discount(discount), ...f.conditions(discount, rule.minSpend)].join(" · ")}</Text>
                  </Stack>
                  <Badge color={state === "active" ? "teal" : "gray"} variant="light" style={{ flexShrink: 0 }}>
                    {t(`state.${state}`)}
                  </Badge>
                </Group>
                <Text size="xs" c={uiColors.textSecondary}>
                  {[
                    f.validRange(rule.validFrom, rule.validUntil),
                    t("issued", { count: rule.issuedCount, limit: rule.issueLimit ?? "∞" }),
                    rule.budget !== null ? t("budget", { amount: f.money(rule.budget) }) : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
                <Group justify="flex-end">
                  <Button size="xs" variant="default" onClick={() => open(rule)}>{t("edit")}</Button>
                </Group>
              </Stack>
            </Card>
          );
        })
      )}

      <Modal
        opened={editor !== null}
        onClose={() => setEditor(null)}
        title={editor?.rule ? t("editTitle") : t("createTitle")}
        centered
        size="lg"
      >
        {editor ? (
          <Stack gap="sm">
            <TextInput
              label={t("field.title")}
              value={editor.form.title}
              onChange={(event) => set({ title: event.currentTarget.value })}
              maxLength={120}
              required
            />
            <Textarea
              label={t("field.description")}
              value={editor.form.description}
              onChange={(event) => set({ description: event.currentTarget.value })}
              maxLength={500}
              autosize
              minRows={2}
            />
            <Stack gap={4}>
              <Text size="sm" fw={500}>{t("field.discountType")}</Text>
              <SegmentedControl
                value={editor.form.discountType}
                onChange={(value) => set({ discountType: value as CouponRuleForm["discountType"], discountValue: "" })}
                data={[
                  { value: "AMOUNT", label: t("field.amount") },
                  { value: "PERCENT", label: t("field.percent") },
                ]}
              />
            </Stack>
            <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
              <MoneyInput
                label={editor.form.discountType === "AMOUNT" ? t("field.amountValue") : t("field.percentValue")}
                value={editor.form.discountValue}
                onChange={(discountValue) => set({ discountValue })}
                percent={editor.form.discountType === "PERCENT"}
                required
              />
              {editor.form.discountType === "PERCENT" ? (
                <MoneyInput
                  label={t("field.maxDiscount")}
                  value={editor.form.maxDiscount}
                  onChange={(maxDiscount) => set({ maxDiscount })}
                />
              ) : null}
              <MoneyInput label={t("field.minSpend")} value={editor.form.minSpend} onChange={(minSpend) => set({ minSpend })} />
              <NumberInput
                label={t("field.issueLimit")}
                description={t("field.optional")}
                value={editor.form.issueLimit}
                onChange={(value) => set({ issueLimit: typeof value === "number" ? value : "" })}
                min={Math.max(1, editor.rule?.issuedCount ?? 1)}
                allowDecimal={false}
                allowNegative={false}
              />
              {scope === "admin" ? (
                <MoneyInput
                  label={t("field.budget")}
                  description={t("field.budgetHint")}
                  value={editor.form.budget}
                  onChange={(budget) => set({ budget })}
                />
              ) : null}
            </SimpleGrid>
            <DatePickerInput
              type="range"
              label={t("field.validity")}
              description={t("field.validityHint")}
              value={[editor.form.firstDay, editor.form.lastDay]}
              onChange={([firstDay, lastDay]) => set({ firstDay, lastDay })}
              valueFormat="DD/MM/YYYY"
              allowSingleDateInRange
              required
            />
            {editor.rule ? (
              <Switch
                label={t("field.active")}
                description={t("field.activeHint")}
                checked={editor.form.active}
                onChange={(event) => set({ active: event.currentTarget.checked })}
              />
            ) : null}
            {editor.rule && editor.rule.issuedCount > 0 ? (
              <Text size="xs" c={uiColors.statusWarningText}>{t("editWarning", { count: editor.rule.issuedCount })}</Text>
            ) : null}
            {save.isError ? (
              <Alert color="red" role="alert">{errorCode === "COUPON_INVALID_REQUEST" ? t("invalid") : t("saveError")}</Alert>
            ) : null}
            <Group justify="flex-end">
              <Button variant="default" disabled={save.isPending} onClick={() => setEditor(null)}>{t("cancel")}</Button>
              <Button disabled={!command} loading={save.isPending} onClick={submit}>{t("save")}</Button>
            </Group>
          </Stack>
        ) : null}
      </Modal>
    </Stack>
  );
}

export function MoneyInput({
  label,
  description,
  value,
  onChange,
  percent = false,
  required,
}: {
  label: string;
  description?: string;
  value: number | "";
  onChange: (value: number | "") => void;
  percent?: boolean;
  required?: boolean;
}) {
  return (
    <NumberInput
      label={label}
      description={description}
      value={value}
      onChange={(next) => onChange(typeof next === "number" ? next : "")}
      min={1}
      max={percent ? 100 : undefined}
      allowDecimal={false}
      allowNegative={false}
      thousandSeparator={percent ? undefined : "."}
      decimalSeparator=","
      suffix={percent ? " %" : " ₫"}
      required={required}
    />
  );
}

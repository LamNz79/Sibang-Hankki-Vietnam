import dayjs from "dayjs";
import "dayjs/locale/ko";
import "dayjs/locale/vi";
import { Card, Group, Stack, Text } from "@mantine/core";
import { DatePicker } from "@mantine/dates";
import { useLocale, useTranslations } from "next-intl";
import { uiColors } from "@/theme";

type BookingDateSelectorProps = {
  value: string | null;
  label: string;
  minDate: string;
  maxDate: string;
  onChange: (date: string | null) => void;
};

/** Calendar control for selecting a date inside the active booking window. */
export function BookingDateSelector({
  value,
  label,
  minDate,
  maxDate,
  onChange,
}: BookingDateSelectorProps) {
  const locale = useLocale();
  const t = useTranslations("CustomerBooking.date");

  return (
    <Stack gap="sm">
      {/* Selected date sits beside the title instead of in a nested card under the calendar. */}
      <Group justify="space-between" align="baseline" wrap="nowrap">
        <Text fw={700} size="lg">
          {t("title")}
        </Text>
        <Text size="sm" fw={600} c={uiColors.textPrimary} aria-live="polite">
          {label}
        </Text>
      </Group>
      <Card
        radius="lg"
        p="sm"
        style={{
          border: `1px solid ${uiColors.border}`,
          background: uiColors.surface,
        }}
      >
        <Stack gap="sm">
          <DatePicker
            fullWidth
            value={value}
            onChange={onChange}
            locale={locale}
            minDate={minDate}
            maxDate={maxDate}
            maxLevel="month"
            getDayProps={(date) => ({
              disabled: dayjs(date).isBefore(dayjs(minDate), "day"),
            })}
            styles={{
              datePickerRoot: { width: "100%" },
              month: { width: "100%" },
              monthCell: { width: "14.2857%" },
              calendarHeader: { maxWidth: "100%" },
              calendarHeaderLevel: {
                flex: 1,
                textAlign: "center",
                fontWeight: 700,
                color: uiColors.textPrimary,
              },
              calendarHeaderControl: {
                border: `1px solid ${uiColors.border}`,
                color: uiColors.textSecondary,
              },
              day: {
                borderRadius: 999,
                // Fixed round cells: wide desktop columns otherwise stretch them into tall ovals.
                width: 44,
                height: 44,
                margin: "0 auto",
                fontWeight: 500,
              },
              weekday: {
                color: uiColors.textSecondary,
                fontWeight: 600,
              },
            }}
          />
        </Stack>
      </Card>
    </Stack>
  );
}

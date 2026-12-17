import Link from "next/link";
import { Box, Card, Drawer, Group, Stack, Text, ThemeIcon, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconAlertCircle, IconCalendarX, IconChevronRight } from "@tabler/icons-react";
import { useFormatter, useTranslations } from "next-intl";
import { OwnerReservationRow } from "@/features/owner/reservations";
import type { OwnerReservation } from "@/features/owner/types";
import { getRestaurantDateKey, restaurantTimeZone, toRestaurantDate } from "@/lib/date-time";
import { uiColors } from "@/theme";

type OwnerDashboardAlertsProps = {
  pending: OwnerReservation[];
  cancellations: OwnerReservation[];
};

/** Requests to answer and guest cancellations across all days, whichever day is open. */
export function OwnerDashboardAlerts({ pending, cancellations }: OwnerDashboardAlertsProps) {
  const t = useTranslations("OwnerDashboard.alerts");
  const tNav = useTranslations("Navigation");
  const format = useFormatter();
  const [opened, list] = useDisclosure(false);
  const today = getRestaurantDateKey();
  const dateLabel = (date: string) =>
    date === today
      ? t("today")
      : format.dateTime(toRestaurantDate(date), {
          weekday: "short",
          day: "numeric",
          month: "numeric",
          timeZone: restaurantTimeZone,
        });
  const pendingDates = [...new Set(pending.map((reservation) => reservation.date))];
  const pendingOn = (date: string) => pending.filter((reservation) => reservation.date === date);

  return (
    <>
      {pending.length > 0 ? (
        <UnstyledButton
          onClick={list.open}
          p="md"
          style={{
            borderRadius: "var(--mantine-radius-lg)",
            background: uiColors.statusWarningSurface,
            border: `1px solid ${uiColors.statusWarningBorder}`,
          }}
        >
          <Group gap="sm" wrap="nowrap">
            <ThemeIcon size={40} radius="xl" variant="light" color="sand">
              <IconAlertCircle size={20} />
            </ThemeIcon>
            <Stack gap={3} style={{ flex: 1, minWidth: 0 }}>
              <Text fw={800} c={uiColors.statusWarningTextStrong}>
                {t("pendingTitle", { count: pending.length })}
              </Text>
              <Text size="sm" c={uiColors.statusWarningTextStrong}>
                {pendingDates.map((date) => `${dateLabel(date)}: ${pendingOn(date).length}`).join(" · ")}
              </Text>
            </Stack>
            <IconChevronRight size={19} color={uiColors.statusWarningTextStrong} />
          </Group>
        </UnstyledButton>
      ) : null}

      {cancellations.length > 0 ? (
        <Card radius="lg" p="md" style={{ background: uiColors.surface, border: `1px solid ${uiColors.borderStrong}` }}>
          <Group gap="sm" wrap="nowrap" align="flex-start">
            <ThemeIcon size={40} radius="xl" variant="light" color="red">
              <IconCalendarX size={20} />
            </ThemeIcon>
            <Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
              <Text fw={800} c={uiColors.textPrimary}>{t("cancelledTitle")}</Text>
              {cancellations.map((reservation) => (
                <Text
                  key={reservation.id}
                  component={Link}
                  href={`/owner/reservations/${reservation.id}`}
                  size="sm"
                  py={4}
                  c={uiColors.textPrimary}
                >
                  {t("cancelledItem", {
                    name: reservation.guestName,
                    date: dateLabel(reservation.date),
                    time: reservation.time,
                    count: reservation.partySize,
                  })}
                </Text>
              ))}
            </Stack>
          </Group>
        </Card>
      ) : null}

      <Drawer
        opened={opened}
        onClose={list.close}
        position="bottom"
        size="72%"
        radius="24px 24px 0 0"
        padding="md"
        title={<Text fw={800}>{t("pendingTitle", { count: pending.length })}</Text>}
        closeButtonProps={{ "aria-label": tNav("close") }}
        styles={{
          content: {
            width: "100%",
            maxWidth: 560,
            left: "50%",
            transform: "translateX(-50%)",
          },
        }}
      >
        <Stack gap="lg" pb="md">
          {pendingDates.map((date) => (
            <Box key={date}>
              <Text size="sm" fw={700} c={uiColors.textSecondary}>{dateLabel(date)}</Text>
              {pendingOn(date).map((reservation) => (
                <OwnerReservationRow key={reservation.id} reservation={reservation} compact />
              ))}
            </Box>
          ))}
        </Stack>
      </Drawer>
    </>
  );
}

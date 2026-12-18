import { Box, Card, Drawer, Group, Stack, Text, ThemeIcon, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconAlertCircle, IconCalendarX, IconChevronRight } from "@tabler/icons-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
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
  if (pending.length === 0 && cancellations.length === 0) return null;

  return (
    <Card radius="lg" p={0} style={{ background: uiColors.surface, border: `1px solid ${uiColors.borderStrong}` }}>
      {pending.length > 0 ? (
        <AlertRow
          title={t("pendingTitle", { count: pending.length })}
          reservations={pending}
          icon={<IconAlertCircle size={20} />}
          iconColor="sand"
          background={uiColors.statusWarningSurface}
        />
      ) : null}
      {cancellations.length > 0 ? (
        <AlertRow
          title={t("cancelledTitle", { count: cancellations.length })}
          reservations={cancellations}
          icon={<IconCalendarX size={20} />}
          iconColor="red"
        />
      ) : null}
    </Card>
  );
}

type AlertRowProps = {
  title: string;
  reservations: OwnerReservation[];
  icon: ReactNode;
  iconColor: string;
  background?: string;
};

/** One alert line: the count per day, opening the bookings behind it. */
function AlertRow({ title, reservations, icon, iconColor, background }: AlertRowProps) {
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
  const dates = [...new Set(reservations.map((reservation) => reservation.date))];
  const on = (date: string) => reservations.filter((reservation) => reservation.date === date);

  return (
    <>
      <UnstyledButton onClick={list.open} px="md" py="sm" style={{ background }}>
        <Group gap="sm" wrap="nowrap">
          <ThemeIcon size={40} radius="xl" variant={background ? "white" : "light"} color={iconColor}>
            {icon}
          </ThemeIcon>
          <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
            <Text fw={800} c={uiColors.textPrimary}>{title}</Text>
            <Text size="sm" c={uiColors.textSecondary}>
              {dates.map((date) => `${dateLabel(date)}: ${on(date).length}`).join(" · ")}
            </Text>
          </Stack>
          <IconChevronRight size={19} color={uiColors.textSecondary} />
        </Group>
      </UnstyledButton>

      <Drawer
        opened={opened}
        onClose={list.close}
        position="bottom"
        size="72%"
        radius="24px 24px 0 0"
        padding="md"
        title={<Text fw={800}>{title}</Text>}
        closeButtonProps={{ "aria-label": tNav("close") }}
        styles={{
          content: {
            width: "100%",
            maxWidth: 560,
            marginLeft: "auto",
            marginRight: "auto",
            left: "50%",
            transform: "translateX(-50%)",
          },
        }}
      >
        <Stack gap="lg" pb="md">
          {dates.map((date) => (
            <Box key={date}>
              <Text size="sm" fw={700} c={uiColors.textSecondary}>{dateLabel(date)}</Text>
              {on(date).map((reservation) => (
                <OwnerReservationRow key={reservation.id} reservation={reservation} compact />
              ))}
            </Box>
          ))}
        </Stack>
      </Drawer>
    </>
  );
}

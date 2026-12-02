import Link from "next/link";
import {
  Card,
  Group,
  Stack,
  Text,
  ThemeIcon,
} from "@mantine/core";
import {
  IconAlertCircle,
  IconCalendarEvent,
  IconChevronRight,
} from "@tabler/icons-react";
import { useTranslations } from "next-intl";
import type { OwnerDashboardSummary } from "@/features/owner/dashboard/hooks/use-owner-dashboard";
import type { OwnerReservation } from "@/features/owner/types";
import { uiColors } from "@/theme";

type OwnerDashboardOverviewProps = {
  summary: OwnerDashboardSummary;
  actionRequiredReservations: OwnerReservation[];
  nextArrival?: OwnerReservation;
};

/** Service metrics and priority cards shown when the dashboard is not filtered. */
export function OwnerDashboardOverview({
  summary,
  actionRequiredReservations,
  nextArrival,
}: OwnerDashboardOverviewProps) {
  const t = useTranslations("OwnerDashboard.overview");
  // One summary line keeps the reservation list on the first screen.
  const summaryParts = [
    t("summary.bookings", { count: summary.bookings }),
    t("summary.guests", { count: summary.expectedGuests }),
    summary.preOrders > 0 ? t("summary.preOrders", { count: summary.preOrders }) : null,
    summary.vipGuests > 0 ? t("summary.vipGuests", { count: summary.vipGuests }) : null,
  ].filter(Boolean);

  return (
    <Stack gap="md">
      <Text size="sm" fw={600} c={uiColors.textSecondary}>
        {summaryParts.join(" · ")}
        {summary.pendingPreOrders > 0 ? (
          <>
            {" · "}
            {/* nowrap: the pending count wraps as one phrase, never mid-phrase */}
            <Text span size="sm" fw={700} c={uiColors.statusWarningTextStrong} style={{ whiteSpace: "nowrap" }}>
              {t("summary.pendingPreOrders", { count: summary.pendingPreOrders })}
            </Text>
          </>
        ) : null}
      </Text>

      {actionRequiredReservations.length > 0 ? (
        <Card
          radius="lg"
          p="md"
          style={{
            background: uiColors.statusWarningSurface,
            border: `1px solid ${uiColors.statusWarningBorder}`,
          }}
        >
          <Group gap="sm" wrap="nowrap" align="flex-start">
            <ThemeIcon size={40} radius="xl" variant="light" color="sand">
              <IconAlertCircle size={20} />
            </ThemeIcon>
            <Stack gap={3} style={{ flex: 1 }}>
              <Text fw={800} c={uiColors.statusWarningTextStrong}>
                {t("attention.title")}
              </Text>
              <Text size="sm" c={uiColors.statusWarningTextStrong}>
                {t("attention.description", {
                  count: actionRequiredReservations.length,
                })}
              </Text>
            </Stack>
            <Link
              href={`/owner/reservations/${actionRequiredReservations[0].id}`}
              style={{
                color: uiColors.statusWarningTextStrong,
                textDecoration: "none",
              }}
            >
              <IconChevronRight size={19} />
            </Link>
          </Group>
        </Card>
      ) : null}

      {nextArrival ? (
        <Link
          href={`/owner/check-in?reservation=${nextArrival.id}`}
          style={{ color: "inherit", textDecoration: "none" }}
        >
          <Card
            radius="lg"
            p="lg"
            style={{
              background: uiColors.brandPrimarySoft,
              border: `1px solid ${uiColors.borderStrong}`,
            }}
          >
            <Group wrap="nowrap">
              <ThemeIcon
                size={46}
                radius="xl"
                variant="light"
                color="warmCoral"
              >
                <IconCalendarEvent size={22} />
              </ThemeIcon>
              <Stack gap={1} style={{ flex: 1 }}>
                <Text size="xs" c={uiColors.textSecondary}>
                  {t("nextArrival")}
                </Text>
                <Text fw={800} c={uiColors.textPrimary}>
                  {nextArrival.time} · {nextArrival.guestName}
                </Text>
                <Text size="xs" c={uiColors.textSecondary}>
                  {nextArrival.tier === "vip" ? `${t("vip")} · ` : ""}
                  {t("guestCount", { count: nextArrival.partySize })}
                  {nextArrival.preOrder ? ` · ${t("preOrder")}` : ""}
                </Text>
              </Stack>
              <IconChevronRight size={18} color={uiColors.brandPrimary} />
            </Group>
          </Card>
        </Link>
      ) : null}
    </Stack>
  );
}

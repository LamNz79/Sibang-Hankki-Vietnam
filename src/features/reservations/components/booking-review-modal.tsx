import { Alert, Box, Button, Group, Modal, Stack, Text } from "@mantine/core";
import { IconCalendarEvent, IconClock, IconMail, IconPhone, IconUser, IconUsers } from "@tabler/icons-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { useReservationBooking } from "@/features/reservations/hooks/use-reservation-booking";
import { uiColors } from "@/theme";

type BookingReviewModalProps = {
  booking: ReturnType<typeof useReservationBooking>;
  restaurantName: string;
  dateLabel: string;
};

/** Last look at a new booking before it is sent. Nothing is paid online. */
export function BookingReviewModal({ booking, restaurantName, dateLabel }: BookingReviewModalProps) {
  const format = useFormatter();
  const t = useTranslations("CustomerBooking");
  const dishes = booking.selectedDishes;
  const money = (value: number) => `${format.number(value)} ${dishes[0]?.currency ?? ""}`;
  // Availability can refresh while this is open and drop the chosen time.
  const timeUnavailable =
    !booking.canSubmit && !booking.submissionPending && !booking.availabilityLoading;

  return (
    <Modal
      opened={booking.reviewOpened}
      onClose={() => {
        if (!booking.submissionPending) booking.closeReview();
      }}
      centered
      title={<Text fw={800} size="lg">{t("review.title")}</Text>}
      closeButtonProps={{ "aria-label": t("review.edit") }}
      radius="lg"
    >
      <Stack gap="md">
        <Box
          p="md"
          style={{
            background: uiColors.surfaceAlt,
            border: `1px solid ${uiColors.border}`,
            borderRadius: "var(--mantine-radius-md)",
          }}
        >
          <Text fw={800} size="lg" mb="xs">{restaurantName}</Text>
          <Stack gap={8}>
            <IconRow icon={IconCalendarEvent}><Text size="sm" fw={600}>{dateLabel}</Text></IconRow>
            <Group gap="xl">
              {booking.selectedTime ? (
                <IconRow icon={IconClock}><Text size="sm" fw={600}>{booking.selectedTime}</Text></IconRow>
              ) : null}
              <IconRow icon={IconUsers}>
                <Text size="sm" fw={600}>{t("footerGuests", { count: booking.selectedGuests })}</Text>
              </IconRow>
            </Group>
          </Stack>
        </Box>

        <Section title={t("contact.title")}>
          {[
            { icon: IconUser, label: t("contact.name"), value: booking.customerName },
            { icon: IconPhone, label: t("contact.phone"), value: booking.customerPhone },
            { icon: IconMail, label: t("review.email"), value: booking.customerEmail },
          ]
            .filter(({ value }) => value.trim())
            .map(({ icon, label, value }) => (
              <Group key={label} justify="space-between" align="flex-start" wrap="nowrap">
                <IconRow icon={icon}>
                  <Text size="sm" c={uiColors.textSecondary} style={{ whiteSpace: "nowrap" }}>{label}</Text>
                </IconRow>
                <Text size="sm" fw={600} ta="right" style={{ overflowWrap: "anywhere" }}>{value}</Text>
              </Group>
            ))}
        </Section>

        {dishes.length > 0 ? (
          <Section title={t("review.dishes")}>
            {dishes.map((dish) => (
              <Group key={dish.id} justify="space-between" align="flex-start" wrap="nowrap">
                <Text size="sm">{dish.quantity} × {dish.name}</Text>
                <Text size="sm" c={uiColors.textSecondary} style={{ whiteSpace: "nowrap" }}>
                  {money(dish.price * dish.quantity)}
                </Text>
              </Group>
            ))}
            <Group justify="space-between" wrap="nowrap" pt={4}>
              <Text size="sm" fw={700}>{t("review.payAtRestaurant")}</Text>
              <Text fw={800} c={uiColors.brandPrimary} style={{ whiteSpace: "nowrap" }}>
                {money(booking.preOrderSubtotal)}
              </Text>
            </Group>
            <Text size="xs" c={uiColors.textSecondary}>{t("review.estimateNote")}</Text>
          </Section>
        ) : null}

        {booking.preOrderNote.trim() ? (
          <Section title={t("review.foodNote")}>
            <NoteText>{booking.preOrderNote}</NoteText>
          </Section>
        ) : null}
        {booking.specialRequest.trim() ? (
          <Section title={t("review.specialRequest")}>
            <NoteText>{booking.specialRequest}</NoteText>
          </Section>
        ) : null}

        {booking.requiresRestaurantConfirmation ? (
          <Alert color="yellow">{t("review.needsConfirmation")}</Alert>
        ) : null}
        {booking.submissionError ? (
          <Alert color="red" title={t("errors.submissionTitle")} role="alert">
            {booking.preOrderErrorKind
              ? t(`errors.preOrder.${booking.preOrderErrorKind}`)
              : t("errors.submissionDescription")}
          </Alert>
        ) : timeUnavailable ? (
          <Alert color="red" role="alert">{t("review.timeUnavailable")}</Alert>
        ) : null}

        <Stack gap="xs">
          <Button
            fullWidth
            size="lg"
            radius="md"
            color="warmCoral"
            disabled={!booking.canSubmit}
            loading={booking.submissionPending}
            onClick={booking.submit}
          >
            {t("submit.reservation")}
          </Button>
          <Button
            fullWidth
            radius="md"
            variant="subtle"
            color="gray"
            disabled={booking.submissionPending}
            onClick={booking.closeReview}
          >
            {t("review.edit")}
          </Button>
        </Stack>
      </Stack>
    </Modal>
  );
}

function IconRow({ icon: Icon, children }: { icon: typeof IconClock; children: ReactNode }) {
  return (
    <Group gap={8} wrap="nowrap">
      <Icon size={18} color={uiColors.brandPrimary} style={{ flexShrink: 0 }} aria-hidden />
      {children}
    </Group>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box pt="sm" style={{ borderTop: `1px solid ${uiColors.border}` }}>
      <Text size="sm" fw={700} mb={8}>{title}</Text>
      <Stack gap={8}>{children}</Stack>
    </Box>
  );
}

function NoteText({ children }: { children: string }) {
  return <Text size="sm" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{children.trim()}</Text>;
}

import { Alert, Box, Button, Group, Modal, Stack, Text } from "@mantine/core";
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
        <Stack gap={2}>
          <Text fw={700}>{restaurantName}</Text>
          <Text size="sm">
            {[dateLabel, booking.selectedTime, t("footerGuests", { count: booking.selectedGuests })]
              .filter(Boolean)
              .join(" · ")}
          </Text>
        </Stack>

        <Section title={t("contact.title")}>
          {[booking.customerName, booking.customerPhone, booking.customerEmail]
            .filter((value) => value.trim())
            .map((value, index) => (
              <Text key={index} size="sm" style={{ overflowWrap: "anywhere" }}>{value}</Text>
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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box pt="sm" style={{ borderTop: `1px solid ${uiColors.border}` }}>
      <Text size="xs" fw={700} c={uiColors.textSecondary} mb={6}>{title}</Text>
      <Stack gap={6}>{children}</Stack>
    </Box>
  );
}

function NoteText({ children }: { children: string }) {
  return <Text size="sm" style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{children.trim()}</Text>;
}

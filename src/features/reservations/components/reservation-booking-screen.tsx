"use client";

import { useRef } from "react";
import { useRouter } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { Alert, Box, Button, Group, SimpleGrid, Stack, Text, Textarea, TextInput } from "@mantine/core";
import { MobileShell } from "@/components/layout/customer";
import { BookingDateSelector } from "@/features/reservations/components/booking-date-selector";
import { BookingGuestSelector } from "@/features/reservations/components/booking-guest-selector";
import { BookingMenuSelector } from "@/features/reservations/components/booking-menu-selector-panel";
import { BookingRestaurantSummary } from "@/features/reservations/components/booking-restaurant-summary";
import { BookingReviewModal } from "@/features/reservations/components/booking-review-modal";
import { BookingTimeSelector } from "@/features/reservations/components/booking-time-selector";
import { ReservationRequestSuccessModal } from "@/features/reservations/components/reservation-request-success-modal";
import type { RestaurantRecord } from "@/features/restaurants/data/types";
import type { BookingPrefillParams } from "@/features/reservations/domain/booking-prefill";
import { useReservationBooking } from "@/features/reservations/hooks/use-reservation-booking";
import { restaurantTimeZone, toRestaurantDate } from "@/lib/date-time";
import { uiColors } from "@/theme";

type ReservationBookingScreenProps = {
  restaurant: RestaurantRecord;
  changeReservationId?: string;
  prefill?: BookingPrefillParams;
};

/** Composes booking controls for the restaurant resolved by the server route. */
export function ReservationBookingScreen({
  restaurant,
  changeReservationId,
  prefill,
}: ReservationBookingScreenProps) {
  const format = useFormatter();
  const t = useTranslations("CustomerBooking");
  const router = useRouter();
  const booking = useReservationBooking({
    restaurant,
    changeReservationId,
    prefill,
  });
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const openReview = () => {
    const invalidField = booking.openReview();
    const refs = { name: nameRef, phone: phoneRef, email: emailRef };
    if (invalidField) refs[invalidField].current?.focus();
  };
  const selectedDateLabel = booking.selectedDate
    ? format.dateTime(toRestaurantDate(booking.selectedDate), {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: restaurantTimeZone,
      })
    : t("date.none");

  return (
    <MobileShell
      title={t("title")}
      subtitle={t("subtitle")}
      backHref={`/restaurants/${restaurant.slug}`}
      bottomNav={null}
      wideOnDesktop
      footerContent={
        // Desktop: the left half recaps the choice, the button sits under the details column.
        <Group justify="space-between" wrap="nowrap" gap={32}>
          <Text visibleFrom="md" fw={600} c={uiColors.textPrimary} aria-live="polite">
            {[
              selectedDateLabel,
              booking.selectedTime,
              t("footerGuests", { count: booking.selectedGuests }),
            ].filter(Boolean).join(" · ")}
          </Text>
          <Box w={{ base: "100%", md: "calc(50% - 16px)" }} style={{ flexShrink: 0 }}>
            <Button
              fullWidth
              radius="md"
              size="lg"
              color="warmCoral"
              disabled={changeReservationId ? !booking.canSubmit : !booking.canReview}
              onClick={changeReservationId ? booking.submit : openReview}
              loading={booking.submissionPending}
            >
              {booking.selectedTime
                ? changeReservationId
                  ? t("submit.change")
                  : t("submit.review")
                : t("submit.selectTime")}
            </Button>
          </Box>
        </Group>
      }
    >
      {/* Desktop: slot choice (left) beside guest details (right). Phones: one column. */}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing={32} verticalSpacing={18}>
        <Stack gap={18}>
          {/* In the left column so the two columns are about the same height on desktop. */}
          <BookingRestaurantSummary restaurant={restaurant} />

          <BookingDateSelector
            value={booking.selectedDate}
            label={selectedDateLabel}
            minDate={booking.bookingStartDate}
            maxDate={booking.bookingEndDate}
            onChange={booking.selectDate}
          />

          {changeReservationId ? null : (
            <BookingGuestSelector
              value={booking.selectedGuests}
              minimum={booking.bookingPolicy.minimumPartySize}
              maximum={booking.bookingPolicy.maximumOnlinePartySize}
              largePartyThreshold={booking.bookingPolicy.largePartyThreshold}
              onChange={booking.selectGuests}
            />
          )}

          {booking.availabilityLoading ? <Text role="status">{t("availability.loading")}</Text> :
          booking.availabilityError ? (
            <Alert color="red" title={t("availability.errorTitle")} role="alert">
              <Text size="sm">{t("availability.errorDescription")}</Text>
              <Button variant="light" color="red" onClick={booking.retryAvailability}>{t("availability.retry")}</Button>
            </Alert>
          ) : (
            <Stack gap="sm">
              {booking.requiresRestaurantConfirmation && booking.availableTimes.length > 0 ? (
                <Alert color="yellow" title={t("availability.confirmationTitle")}>
                  {t("availability.confirmationDescription")}
                </Alert>
              ) : null}
              <BookingTimeSelector
                times={booking.availableTimes}
                value={booking.selectedTime}
                onChange={booking.selectTime}
              />
            </Stack>
          )}
        </Stack>

        <Stack gap={18}>
          {changeReservationId ? (
            <Stack gap="sm">
              <Alert color="blue" title={t("change.title")}>
                {t("change.description", { count: booking.selectedGuests })}
              </Alert>
              <Textarea
                label={t("change.messageLabel")}
                placeholder={t("change.messagePlaceholder")}
                value={booking.changeMessage}
                onChange={(event) => booking.setChangeMessage(event.currentTarget.value)}
                maxLength={1000}
                autosize
                minRows={2}
              />
            </Stack>
          ) : (
            <>
              <Stack gap="sm">
                <Text fw={700}>{t("contact.title")}</Text>
                <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm" verticalSpacing="sm">
                  <TextInput
                    ref={nameRef}
                    label={t("contact.name")}
                    value={booking.customerName}
                    onChange={(event) => booking.setCustomerName(event.currentTarget.value)}
                    autoComplete="name"
                    maxLength={120}
                    error={booking.customerNameMissing ? t("contact.missingName") : undefined}
                    required
                  />
                  <TextInput
                    ref={phoneRef}
                    label={t("contact.phone")}
                    type="tel"
                    value={booking.customerPhone}
                    onChange={(event) => booking.setCustomerPhone(event.currentTarget.value)}
                    autoComplete="tel"
                    maxLength={30}
                    error={booking.customerPhoneInvalid ? t("contact.invalidPhone") : undefined}
                    required
                  />
                </SimpleGrid>
                <TextInput
                  ref={emailRef}
                  label={t("contact.email")}
                  type="email"
                  value={booking.customerEmail}
                  onChange={(event) => booking.setCustomerEmail(event.currentTarget.value)}
                  autoComplete="email"
                  maxLength={320}
                  error={booking.customerEmailInvalid ? t("contact.invalidEmail") : undefined}
                />
              </Stack>

              <Stack gap="sm">
                <Text fw={700}>{t("requests.title")}</Text>
                <Text size="sm" c="dimmed">
                  {t("requests.description")}
                </Text>
                <Textarea
                  label={t("requests.specialRequest")}
                  placeholder={t("requests.specialRequestPlaceholder")}
                  value={booking.specialRequest}
                  onChange={(event) => booking.setSpecialRequest(event.currentTarget.value)}
                  maxLength={1000}
                  autosize
                  minRows={2}
                />
                {booking.preOrderEnabled ? (
                  <BookingMenuSelector
                    categories={restaurant.menuCategories}
                    quantities={booking.preOrderQuantities}
                    onChange={booking.setPreOrderQuantity}
                  />
                ) : null}
                <Textarea
                  label={t(booking.preOrderEnabled ? "requests.preOrder" : "requests.preOrderNoteOnly")}
                  description={t(
                    booking.preOrderEnabled
                      ? "requests.preOrderDescription"
                      : "requests.preOrderNoteOnlyDescription",
                  )}
                  placeholder={t("requests.preOrderPlaceholder")}
                  value={booking.preOrderNote}
                  onChange={(event) => booking.setPreOrderNote(event.currentTarget.value)}
                  maxLength={1000}
                  autosize
                  minRows={2}
                />
                {booking.preOrderBelowMinimum ? (
                  <Alert color="red">
                    {t("requests.preOrderBelowMinimum", {
                      amount: booking.preOrderMinSubtotal ?? 0,
                    })}
                  </Alert>
                ) : null}
              </Stack>
            </>
          )}

          {booking.changeReservationUnavailable ? (
            <Alert color="red" title={t("errors.changeTitle")}>
              {t("errors.changeDescription")}
            </Alert>
          ) : null}

          {booking.submissionError ? (
            <Alert color="red" title={t("errors.submissionTitle")} role="alert">
              {booking.preOrderErrorKind
                ? t(`errors.preOrder.${booking.preOrderErrorKind}`)
                : t("errors.submissionDescription")}
            </Alert>
          ) : null}
        </Stack>
      </SimpleGrid>

      <BookingReviewModal
        booking={booking}
        restaurantName={restaurant.name}
        dateLabel={selectedDateLabel}
      />

      <ReservationRequestSuccessModal
        opened={booking.successOpened}
        reservation={booking.submittedReservation}
        isChangeRequest={Boolean(changeReservationId)}
        onClose={booking.closeSuccess}
        onViewDetails={(reservation) =>
          router.push(`/reservations/${reservation.id}`)
        }
        onExploreRestaurants={() => router.push("/restaurants")}
      />
    </MobileShell>
  );
}

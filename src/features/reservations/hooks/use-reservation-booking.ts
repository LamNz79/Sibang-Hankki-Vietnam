"use client";

import { useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import { getCustomerProfile } from "@/features/account/data/customer-profile";
import type { RestaurantRecord } from "@/features/restaurants/data/types";
import {
  saveReservation,
} from "@/features/reservations/data/reservation-storage";
import {
  ReservationStatus,
  VisitStatus,
  type CustomerReservation,
} from "@/features/reservations/types";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getAvailability } from "@/features/reservations/data/availability";
import {
  createReservation,
  PreOrderRequestError,
} from "@/features/reservations/data/create-reservation";
import {
  buildPreOrderItems,
  preOrderSubtotal,
  selectedMenuItems,
} from "@/features/reservations/domain/pre-order";
import {
  getBookingWindowEndDate,
  resolveBookingPolicy,
} from "@/features/reservations/domain/booking-policy";
import {
  useCustomerReservation,
  useRequestAnotherTime,
  useRequestReservationChange,
} from "@/features/reservations/hooks/use-customer-reservations";
import {
  parseBookingPrefill,
  type BookingPrefillParams,
} from "@/features/reservations/domain/booking-prefill";
import { isValidPhone } from "@/features/reservations/domain/phone";
import { getRestaurantDateKey } from "@/lib/date-time";
import { createRandomId } from "@/lib/random-id";

type UseReservationBookingOptions = {
  restaurant: RestaurantRecord;
  changeReservationId?: string | null;
  /** Raw date/time/guests from the URL, e.g. a slot tapped on the restaurant page. */
  prefill?: BookingPrefillParams;
};

/**
 * Owns booking selections and submission while leaving route rendering and
 * post-submit navigation to the booking screen and its child components.
 */
export function useReservationBooking({
  restaurant,
  changeReservationId,
  prefill,
}: UseReservationBookingOptions) {
  const bookingPolicy = resolveBookingPolicy(restaurant.bookingPolicy);
  const bookingStartDate = useMemo(
    () => dayjs(getRestaurantDateKey()),
    [],
  );
  const bookingEndDate = useMemo(
    () => getBookingWindowEndDate(bookingStartDate, bookingPolicy.bookingWindowDays),
    [bookingPolicy.bookingWindowDays, bookingStartDate],
  );
  const defaultDate = bookingStartDate.format("YYYY-MM-DD");
  const [initial] = useState(() => parseBookingPrefill(
    prefill ?? {},
    bookingPolicy,
    defaultDate,
    bookingEndDate.format("YYYY-MM-DD"),
  ));

  const [selectedDate, setSelectedDate] = useState<string | null>(initial.date ?? defaultDate);
  const [selectedGuests, setSelectedGuests] = useState(
    initial.guests ?? bookingPolicy.minimumPartySize,
  );
  const [selectedTime, setSelectedTime] = useState<string | null>(initial.time ?? null);
  // null = not typed yet, so a signed-in customer's profile fills the field.
  const [typedName, setCustomerName] = useState<string | null>(null);
  const [typedPhone, setCustomerPhone] = useState<string | null>(null);
  const [typedEmail, setCustomerEmail] = useState<string | null>(null);
  const profile = useQuery({
    queryKey: ["customer-profile"],
    queryFn: ({ signal }) => getCustomerProfile(signal),
    retry: false,
    enabled: !changeReservationId,
  }).data;
  const customerName = typedName ?? profile?.name ?? "";
  const customerPhone = typedPhone ?? profile?.phone ?? "";
  const customerEmail = typedEmail ?? profile?.email ?? "";
  const [specialRequest, setSpecialRequest] = useState("");
  const [preOrderNote, setPreOrderNote] = useState("");
  const [preOrderQuantities, setPreOrderQuantities] = useState<
    Record<string, number>
  >({});
  const [changeMessage, setChangeMessage] = useState("");
  const [submittedReservation, setSubmittedReservation] =
    useState<CustomerReservation | null>(null);
  const [successOpened, setSuccessOpened] = useState(false);
  const [reviewOpened, setReviewOpened] = useState(false);
  const [contactChecked, setContactChecked] = useState(false);
  const idempotencyKey = useRef<string | null>(null);
  const changingReservation = useCustomerReservation(changeReservationId ?? "");
  const changeMutation = useRequestAnotherTime(changingReservation);
  const directChangeMutation = useRequestReservationChange(changingReservation);
  const partySize = changingReservation?.guests ?? selectedGuests;

  const selectedDateIso =
    selectedDate ?? bookingStartDate.format("YYYY-MM-DD");
  const availability = useQuery({
    queryKey: ["availability", restaurant.slug, selectedDateIso, partySize],
    queryFn: ({ signal }) => getAvailability(restaurant.slug, selectedDateIso, partySize, signal),
    retry: false,
    enabled: !changeReservationId || Boolean(changingReservation),
  });
  const availableTimes = availability.isFetching || availability.isError
    ? [] : availability.data?.slots ?? [];
  const validEmail = !customerEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail);
  const nameMissing = !customerName.trim();
  const phoneInvalid = !isValidPhone(customerPhone);
  const contactValid = !nameMissing && !phoneInvalid && validEmail;
  const preOrderEnabled = restaurant.preOrderEnabled === true &&
    restaurant.menuCategories.some((category) => category.items.length > 0);
  const preOrderItems = preOrderEnabled
    ? buildPreOrderItems(restaurant.menuCategories, preOrderQuantities)
    : [];
  const subtotal = preOrderSubtotal(restaurant.menuCategories, preOrderQuantities);
  const preOrderMinSubtotal = restaurant.preOrderMinSubtotal ?? null;
  const preOrderBelowMinimum = preOrderItems.length > 0 &&
    preOrderMinSubtotal !== null && subtotal < preOrderMinSubtotal;
  const createMutation = useMutation({
    mutationFn: createReservation,
    onSuccess: (response) => {
      const reservation: CustomerReservation = {
        id: response.id,
        reference: response.reference,
        managementToken: response.managementToken ?? undefined,
        accountLinked: !response.managementToken,
        restaurantSlug: response.restaurantSlug,
        restaurantName: restaurant.name,
        district: restaurant.district,
        cuisineLabel: restaurant.cuisineLabel,
        restaurantImageUrl: restaurant.imageUrl ?? undefined,
        restaurantImageAlt: restaurant.imageAlt ?? undefined,
        date: response.date,
        time: response.time,
        guests: response.partySize,
        specialRequest: specialRequest.trim() || undefined,
        preOrder: preOrderNote.trim() || undefined,
        status:
          response.status === "CONFIRMED"
            ? ReservationStatus.Confirmed
            : ReservationStatus.Pending,
        visitStatus:
          response.status === "CONFIRMED" ? VisitStatus.Expected : undefined,
        createdAt: response.createdAt,
        updatedAt: response.createdAt,
      };

      saveReservation(reservation);
      setSubmittedReservation(reservation);
      setReviewOpened(false);
      setSuccessOpened(true);
    },
  });
  /** Contact details are checked on click, so a missing field can be pointed out. */
  const canReview = Boolean(
    selectedTime &&
      availableTimes.includes(selectedTime) &&
      !preOrderBelowMinimum &&
      !createMutation.isPending,
  );
  const canSubmitNewReservation = canReview && contactValid;
  const canSubmitChange = Boolean(
    changeReservationId &&
      changingReservation &&
      changingReservation.changeRequest?.status !== "PENDING" &&
      (changingReservation.status === ReservationStatus.Pending ||
        (changingReservation.status === ReservationStatus.Confirmed &&
          (!changingReservation.visitStatus ||
            changingReservation.visitStatus === VisitStatus.Expected))) &&
      changingReservation.restaurantSlug === restaurant.slug &&
      selectedTime &&
      availableTimes.includes(selectedTime) &&
      !changeMutation.isPending,
  );
  const canSubmit = changeReservationId
    ? canSubmitChange
    : canSubmitNewReservation;

  const resetSubmission = () => {
    idempotencyKey.current = null;
    createMutation.reset();
    changeMutation.reset();
    directChangeMutation.reset();
  };

  const selectDate = (date: string | null) => {
    if (!date) return;

    const nextDate = dayjs(date);
    if (
      nextDate.isBefore(bookingStartDate, "day") ||
      nextDate.isAfter(bookingEndDate, "day")
    ) {
      return;
    }

    setSelectedDate(date);
    setSelectedTime(null);
    resetSubmission();
  };

  const selectGuests = (guests: number) => {
    setSelectedGuests(guests);
    setSelectedTime(null);
    resetSubmission();
  };

  const selectTime = (time: string | null) => {
    setSelectedTime(time);
    resetSubmission();
  };

  const submit = () => {
    if (!selectedDate || !selectedTime || !canSubmit) return;

    if (changeReservationId) {
      const mutation = changingReservation?.alternativeProposal?.id
        ? changeMutation
        : directChangeMutation;
      mutation.mutate(
        {
          date: selectedDate,
          time: selectedTime,
          ...(!changingReservation?.alternativeProposal?.id
            ? { message: changeMessage.trim() || undefined }
            : {}),
        },
        {
          onSuccess: (reservation) => {
            setSubmittedReservation(reservation);
            setSuccessOpened(true);
          },
        },
      );
      return;
    }

    idempotencyKey.current ??= createRandomId();
    createMutation.mutate({
      idempotencyKey: idempotencyKey.current,
      restaurantSlug: restaurant.slug,
      date: selectedDate,
      time: selectedTime,
      partySize: selectedGuests,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim() || undefined,
      specialRequest: specialRequest.trim() || undefined,
      preOrderNote: preOrderNote.trim() || undefined,
      preOrderItems: preOrderItems.length > 0 ? preOrderItems : undefined,
    });
  };

  return {
    bookingStartDate: bookingStartDate.format("YYYY-MM-DD"),
    bookingEndDate: bookingEndDate.format("YYYY-MM-DD"),
    selectedDate,
    selectDate,
    selectedGuests: partySize,
    bookingPolicy,
    changingReservation,
    selectGuests,
    selectedTime,
    selectTime,
    customerName,
    setCustomerName: (value: string) => {
      setCustomerName(value);
      resetSubmission();
    },
    customerPhone,
    setCustomerPhone: (value: string) => {
      setCustomerPhone(value);
      resetSubmission();
    },
    customerEmail,
    setCustomerEmail: (value: string) => {
      setCustomerEmail(value);
      resetSubmission();
    },
    customerEmailInvalid: !validEmail,
    customerNameMissing: contactChecked && nameMissing,
    customerPhoneInvalid: contactChecked && phoneInvalid,
    specialRequest,
    setSpecialRequest: (value: string) => {
      setSpecialRequest(value);
      resetSubmission();
    },
    preOrderNote,
    setPreOrderNote: (value: string) => {
      setPreOrderNote(value);
      resetSubmission();
    },
    preOrderQuantities,
    setPreOrderQuantity: (itemId: string, quantity: number) => {
      setPreOrderQuantities((current) => {
        const next = { ...current };
        if (quantity > 0) next[itemId] = Math.min(quantity, 20);
        else delete next[itemId];
        return next;
      });
      resetSubmission();
    },
    preOrderEnabled,
    selectedDishes: preOrderEnabled
      ? selectedMenuItems(restaurant.menuCategories, preOrderQuantities)
      : [],
    preOrderSubtotal: subtotal,
    preOrderMinSubtotal,
    preOrderBelowMinimum,
    changeMessage,
    setChangeMessage: (value: string) => {
      setChangeMessage(value);
      resetSubmission();
    },
    availableTimes,
    canSubmit,
    canReview,
    availabilityLoading: availability.isPending || availability.isFetching,
    availabilityError: availability.error?.message,
    retryAvailability: () => void availability.refetch(),
    requiresRestaurantConfirmation: availability.data?.requiresRestaurantConfirmation ?? false,
    submissionPending:
      createMutation.isPending ||
      changeMutation.isPending ||
      directChangeMutation.isPending,
    submissionError:
      createMutation.error?.message ??
      changeMutation.error?.message ??
      directChangeMutation.error?.message,
    preOrderErrorKind:
      createMutation.error instanceof PreOrderRequestError
        ? createMutation.error.kind
        : null,
    changeReservationUnavailable: Boolean(
      changeReservationId && changingReservation && !canSubmitChange &&
      changingReservation.changeRequest?.status === "PENDING",
    ),
    reviewOpened,
    /** Opens the review, or returns the first contact field the guest has to fix. */
    openReview: (): "name" | "phone" | "email" | null => {
      setContactChecked(true);
      if (nameMissing) return "name";
      if (phoneInvalid) return "phone";
      if (!validEmail) return "email";
      setReviewOpened(true);
      return null;
    },
    closeReview: () => setReviewOpened(false),
    submittedReservation,
    successOpened,
    closeSuccess: () => setSuccessOpened(false),
    submit,
  };
}

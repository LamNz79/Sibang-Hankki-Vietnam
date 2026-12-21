import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { ReservationStatus, type CustomerReservation } from "@/features/reservations/types";
import { ApiError } from "@/lib/api/client";
import { getAccountReservationsRefreshInterval, storeUpdatedReservation } from "./use-customer-reservations";

describe("storeUpdatedReservation", () => {
  const confirmed: CustomerReservation = {
    id: "reservation-id",
    reference: "SHK-123",
    restaurantSlug: "royal-pavilion",
    restaurantName: "The Royal Pavilion",
    district: "District 1",
    cuisineLabel: "Chinese",
    date: "2026-10-08",
    time: "13:30",
    guests: 4,
    status: ReservationStatus.Confirmed,
    createdAt: "2026-10-06T00:00:00Z",
    accountLinked: true,
  };
  const cancelled = { ...confirmed, status: ReservationStatus.Cancelled };

  it("updates the detail entry an account booking's page reads, not only the list", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["customer-account-reservations"], [confirmed]);
    queryClient.setQueryData(["customer-account-reservations", confirmed.id], confirmed);

    storeUpdatedReservation(queryClient, cancelled);

    expect(queryClient.getQueryData(["customer-account-reservations", confirmed.id])).toEqual(cancelled);
    expect(queryClient.getQueryData(["customer-account-reservations"])).toEqual([cancelled]);
  });

  it("leaves no detail entry for a guest booking, so its token query stays the source", () => {
    const queryClient = new QueryClient();
    storeUpdatedReservation(queryClient, { ...cancelled, accountLinked: false });

    expect(queryClient.getQueryData(["customer-account-reservations", confirmed.id])).toBeUndefined();
    expect(queryClient.getQueryData(["customer-reservations", confirmed.id])).toMatchObject({ status: ReservationStatus.Cancelled });
  });
});

describe("customer reservation refresh interval", () => {
  it("stops polling after the API identifies an unauthenticated guest", () => {
    expect(getAccountReservationsRefreshInterval(null, null)).toBe(false);
  });

  it("stops polling after an authorization error", () => {
    expect(
      getAccountReservationsRefreshInterval(
        undefined,
        new ApiError(401, "Unauthorized"),
      ),
    ).toBe(false);
  });

  it("keeps polling while account data is available", () => {
    expect(getAccountReservationsRefreshInterval([], null)).toBe(15_000);
  });
});

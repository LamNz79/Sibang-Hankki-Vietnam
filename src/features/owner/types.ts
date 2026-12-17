import type { ReservationCouponRecord } from "@/features/coupons/data/contract";
import {
  ReservationStatus,
  VisitStatus,
  type ReservationPreOrder,
} from "@/features/reservations/types";

/** Loyalty segment assigned to an owner-side guest profile. */
export type GuestTier = "vip" | "regular" | "new";

/** Customer response visible to staff during an alternative-time workflow. */
export type OwnerCustomerResponse =
  | {
      kind: "awaiting-customer";
      proposedDate: string;
      proposedTime: string;
      message?: string;
    }
  | {
      kind: "accepted-alternative";
      previousDate?: string;
      previousTime?: string;
    }
  | {
      kind: "declined-alternative";
      proposedDate?: string;
      proposedTime?: string;
    }
  | {
      kind: "requested-another-time";
      previousDate?: string;
      previousTime?: string;
    }
  | {
      kind: "change-request";
      requestId: string;
      requestedDate: string;
      requestedTime: string;
      message?: string;
    };

/** Last operational response made by restaurant staff for a request. */
export type OwnerRequestResponse =
  | { kind: "pending" }
  | { kind: "alternative-sent"; slot: string }
  | { kind: "unavailable"; reason: string };

/** Reservation shape consumed by owner operational screens. */
export type OwnerReservation = {
  id: string;
  time: string;
  guestName: string;
  initials: string;
  date: string;
  table: string;
  partySize: number;
  reservationStatus: ReservationStatus;
  visitStatus: VisitStatus;
  tier?: GuestTier;
  preOrder?: boolean;
  /** Guest pre-order note (free text). */
  preOrderName?: string;
  menuPreOrder?: ReservationPreOrder;
  coupon?: ReservationCouponRecord;
  note?: string;
  phone?: string;
  email?: string;
  reference: string;
  checkInToken?: string;
  visits: number;
  points: number;
  lastVisit?: string;
  customerResponse?: OwnerCustomerResponse;
  /** ISO time the guest cancelled; unset when the restaurant cancelled. */
  cancelledByCustomerAt?: string;
  requestResponse?: OwnerRequestResponse;
};

/** Marketing campaign summary used by the owner marketing prototype. */
export type OwnerCampaign = {
  id: string;
  name: string;
  status: "Active" | "Scheduled" | "Draft";
  detail: string;
  bookings: string;
  color: string;
};

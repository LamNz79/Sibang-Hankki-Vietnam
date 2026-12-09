import type { ReservationCouponRecord } from "@/features/coupons/data/contract";

// shortcut: owner reservation responses do not expose the restaurant threshold yet.
export const LARGE_PARTY_THRESHOLD = 10;

/** Lifecycle of a reservation request before the guest arrives. */
export enum ReservationStatus {
  Pending = "pending",
  AlternativeProposed = "alternative-proposed",
  Confirmed = "confirmed",
  Declined = "declined",
  Expired = "expired",
  Cancelled = "cancelled",
}

/** Operational visit lifecycle managed by restaurant staff. */
export enum VisitStatus {
  Expected = "expected",
  Arrived = "arrived",
  Seated = "seated",
  Completed = "completed",
  NoShow = "no-show",
}

/** Last explicit response made by the customer during a time-change flow. */
export enum ReservationCustomerAction {
  AcceptedAlternative = "accepted-alternative",
  DeclinedAlternative = "declined-alternative",
  RequestedAnotherTime = "requested-another-time",
}

/** Status value shown in owner-facing reservation lists. */
export type ReservationDisplayStatus = ReservationStatus | VisitStatus;

/** Alternative date and time proposed by the restaurant. */
export interface CustomerAlternativeProposal {
  id?: string;
  date: string;
  time: string;
  message?: string;
  proposedAt: string;
  respondBy?: string;
}

/** Customer-requested slot waiting for the restaurant's decision. */
export interface CustomerChangeRequest {
  id: string;
  date: string;
  time: string;
  message?: string;
  status: "PENDING" | "DECLINED";
}

/** Menu pre-order linked to a reservation, as returned by the API (pay at restaurant). */
export interface ReservationPreOrder {
  id: string;
  status: "SUBMITTED" | "ACCEPTED" | "DECLINED" | "CANCELLED";
  paymentMode: "PAY_AT_RESTAURANT";
  subtotal: number;
  currency: string;
  items: {
    menuId: string | null;
    name: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  declineReason: string | null;
  decidedAt: string | null;
}

/** Customer-facing reservation record currently persisted by the prototype. */
export interface CustomerReservation {
  id: string;
  restaurantSlug: string;
  restaurantName: string;
  district: string;
  cuisineLabel: string;
  /** Joined from the restaurant list so the cuisine can be translated. */
  cuisineKey?: string;
  restaurantImageUrl?: string;
  restaurantImageAlt?: string;
  date: string;
  time: string;
  guests: number;
  status: ReservationStatus;
  reference?: string;
  managementToken?: string;
  accountLinked?: boolean;
  checkInToken?: string;
  visitStatus?: VisitStatus;
  alternativeProposal?: CustomerAlternativeProposal;
  changeRequest?: CustomerChangeRequest;
  previousDate?: string;
  previousTime?: string;
  /** Guest note about the pre-order (free text). */
  preOrder?: string;
  menuPreOrder?: ReservationPreOrder;
  /** Coupon attached to an account reservation (APPLIED, or CONFIRMED at check-in). */
  coupon?: ReservationCouponRecord;
  specialRequest?: string;
  customerAction?: ReservationCustomerAction;
  createdAt: string;
  updatedAt?: string;
}

/** Minimum information required to create or resubmit a reservation request. */
export type ReservationRequestInput = Pick<
  CustomerReservation,
  | "id"
  | "restaurantSlug"
  | "restaurantName"
  | "district"
  | "cuisineLabel"
  | "date"
  | "time"
  | "guests"
>;

/** Information required for the restaurant to propose another booking slot. */
export type AlternativeProposalInput = Pick<
  CustomerReservation,
  | "id"
  | "restaurantSlug"
  | "restaurantName"
  | "district"
  | "cuisineLabel"
  | "date"
  | "time"
  | "guests"
  | "reference"
  | "preOrder"
  | "specialRequest"
> & {
  proposedDate: string;
  proposedTime: string;
  message?: string;
  respondBy?: string;
};

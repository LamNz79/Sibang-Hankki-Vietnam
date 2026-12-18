import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { getCsrfToken } from "@/features/auth/data/session";
import type { ReservationCouponRecord } from "@/features/coupons/data/contract";
import type { OwnerReservation } from "@/features/owner/types";
import {
  ReservationStatus,
  VisitStatus,
  type ReservationPreOrder,
} from "@/features/reservations/types";
import { ApiError, apiFetch } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";
import { createRandomId } from "@/lib/random-id";

dayjs.extend(utc);
dayjs.extend(timezone);

type OwnerReservationRecord = {
  id: string;
  reference: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  startsAt: string;
  endsAt: string;
  partySize: number;
  status: keyof typeof reservationStatuses;
  visitStatus: keyof typeof visitStatuses | null;
  specialRequest?: string | null;
  preOrderNote?: string | null;
  preOrder?: ReservationPreOrder | null;
  coupon?: ReservationCouponRecord | null;
  createdAt: string;
  updatedAt: string;
  cancelledByCustomerAt?: string | null;
  alternativeProposal?: {
    id: string;
    startsAt: string;
    message?: string | null;
    respondBy?: string | null;
    status: "PENDING" | "ACCEPTED" | "DECLINED";
    initiator?: "RESTAURANT" | "CUSTOMER";
    createdAt: string;
  } | null;
};

export type OwnerAlternativeProposalInput = {
  proposedDate: string;
  proposedTime: string;
  message?: string;
};

export type OwnerReservationPageStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CANCELLED"
  | "DECLINED"
  | "NO_SHOW";

export type OwnerReservationPageParams = {
  page: number;
  size: number;
  query?: string;
  status?: OwnerReservationPageStatus;
  dateFrom?: string;
  dateTo?: string;
};

export type CreateOwnerWalkIn = {
  customerName: string;
  customerPhone: string;
  partySize: number;
  specialRequest?: string;
};

type OwnerReservationPageRecord = {
  items: OwnerReservationRecord[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  summary: {
    confirmed: number;
    checkedIn: number;
    cancelled: number;
    noShow: number;
  };
};

export type OwnerReservationPage = Omit<OwnerReservationPageRecord, "items"> & {
  reservations: OwnerReservation[];
};

const reservationStatuses = {
  PENDING: ReservationStatus.Pending,
  ALTERNATIVE_PROPOSED: ReservationStatus.AlternativeProposed,
  CONFIRMED: ReservationStatus.Confirmed,
  DECLINED: ReservationStatus.Declined,
  EXPIRED: ReservationStatus.Expired,
  CANCELLED: ReservationStatus.Cancelled,
};

const visitStatuses = {
  EXPECTED: VisitStatus.Expected,
  ARRIVED: VisitStatus.Arrived,
  SEATED: VisitStatus.Seated,
  COMPLETED: VisitStatus.Completed,
  NO_SHOW: VisitStatus.NoShow,
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0]?.toLocaleUpperCase())
    .join("");
}

export function toOwnerReservation(record: OwnerReservationRecord): OwnerReservation {
  // ponytail: the owner API does not expose restaurant timezone yet; use the project default until it does.
  const startsAt = dayjs(record.startsAt).tz("Asia/Ho_Chi_Minh");
  const proposal = record.alternativeProposal;
  const proposalStartsAt = proposal
    ? dayjs(proposal.startsAt).tz("Asia/Ho_Chi_Minh")
    : null;
  const isCustomerProposal = proposal?.initiator === "CUSTOMER";
  const customerResponse: OwnerReservation["customerResponse"] =
    isCustomerProposal &&
    proposal?.status === "PENDING" &&
    proposalStartsAt
      ? {
          kind: "change-request",
          requestId: proposal.id,
          requestedDate: proposalStartsAt.format("YYYY-MM-DD"),
          requestedTime: proposalStartsAt.format("HH:mm"),
          message: proposal.message ?? undefined,
        }
      : record.status === "ALTERNATIVE_PROPOSED" &&
          proposal?.status === "PENDING" &&
          !isCustomerProposal &&
          proposalStartsAt
      ? {
          kind: "awaiting-customer",
          proposedDate: proposalStartsAt.format("YYYY-MM-DD"),
          proposedTime: proposalStartsAt.format("HH:mm"),
          message: proposal.message ?? undefined,
        }
      : record.status === "CONFIRMED" &&
          !isCustomerProposal &&
          proposal?.status === "ACCEPTED"
        ? { kind: "accepted-alternative" }
        : record.status === "DECLINED" &&
            !isCustomerProposal &&
            proposal?.status === "DECLINED" &&
            proposalStartsAt
          ? {
              kind: "declined-alternative",
              proposedDate: proposalStartsAt.format("YYYY-MM-DD"),
              proposedTime: proposalStartsAt.format("HH:mm"),
            }
          : record.status === "PENDING" &&
              !isCustomerProposal &&
              proposal?.status === "DECLINED"
            ? { kind: "requested-another-time" }
          : undefined;
  return {
    id: record.id,
    date: startsAt.format("YYYY-MM-DD"),
    time: startsAt.format("HH:mm"),
    guestName: record.customerName,
    initials: initials(record.customerName),
    table: "Not assigned",
    partySize: record.partySize,
    reservationStatus: reservationStatuses[record.status],
    visitStatus: record.visitStatus
      ? visitStatuses[record.visitStatus]
      : VisitStatus.Expected,
    preOrder: Boolean(record.preOrder || record.preOrderNote),
    preOrderName: record.preOrderNote ?? undefined,
    menuPreOrder: record.preOrder ?? undefined,
    coupon: record.coupon ?? undefined,
    note: record.specialRequest ?? undefined,
    phone: record.customerPhone,
    email: record.customerEmail ?? undefined,
    reference: record.reference,
    visits: 0,
    points: 0,
    customerResponse,
    cancelledByCustomerAt: record.cancelledByCustomerAt ?? undefined,
  };
}

export async function getOwnerReservations(signal?: AbortSignal) {
  const records = await apiFetch<OwnerReservationRecord[]>(
    apiEndpoints.ownerReservations,
    { cache: "no-store", signal },
  );
  return records.map(toOwnerReservation);
}

export async function getOwnerReservationPage(
  params: OwnerReservationPageParams,
  signal?: AbortSignal,
): Promise<OwnerReservationPage> {
  const searchParams = new URLSearchParams({
    page: String(params.page),
    size: String(params.size),
  });
  for (const key of ["query", "status", "dateFrom", "dateTo"] as const) {
    const value = params[key];
    if (value) searchParams.set(key, value);
  }
  const { items, ...page } = await apiFetch<OwnerReservationPageRecord>(
    `${apiEndpoints.ownerReservationsPaged}?${searchParams}`,
    { cache: "no-store", signal },
  );
  return {
    ...page,
    reservations: items.map(toOwnerReservation),
  };
}

export async function getOwnerReservation(id: string, signal?: AbortSignal) {
  const record = await apiFetch<OwnerReservationRecord>(
    apiEndpoints.ownerReservation(id),
    { cache: "no-store", signal },
  );
  return toOwnerReservation(record);
}

export async function createOwnerWalkIn(input: CreateOwnerWalkIn) {
  const csrf = await getCsrfToken();
  const record = await apiFetch<OwnerReservationRecord>(
    apiEndpoints.ownerWalkIns,
    {
      method: "POST",
      headers: {
        [csrf.headerName]: csrf.token,
        "Idempotency-Key": createRandomId(),
      },
      body: JSON.stringify(input),
    },
  );
  return toOwnerReservation(record);
}

async function postOwnerReservation(
  path: string,
  body?: unknown,
) {
  const csrf = await getCsrfToken();
  const record = await apiFetch<OwnerReservationRecord>(path, {
    method: "POST",
    headers: { [csrf.headerName]: csrf.token },
    body: body ? JSON.stringify(body) : undefined,
  });
  return toOwnerReservation(record);
}

export function proposeAlternativeOwnerReservation(
  id: string,
  proposal: OwnerAlternativeProposalInput,
) {
  return postOwnerReservation(
    apiEndpoints.ownerReservationProposals(id),
    proposal,
  );
}

export function respondToOwnerReservationChangeRequest(
  id: string,
  requestId: string,
  action: "accept" | "decline",
) {
  return postOwnerReservation(
    apiEndpoints.respondToOwnerReservationChangeRequest(id, requestId, action),
  );
}

export function confirmOwnerReservation(id: string) {
  return postOwnerReservation(apiEndpoints.confirmOwnerReservation(id));
}

export function declineOwnerReservation(id: string, reason: string) {
  return postOwnerReservation(apiEndpoints.declineOwnerReservation(id), { reason });
}

export function cancelOwnerReservation(id: string, reason: string) {
  return postOwnerReservation(apiEndpoints.cancelOwnerReservation(id), { reason });
}

export function acceptOwnerPreOrder(id: string) {
  return postOwnerReservation(apiEndpoints.acceptOwnerPreOrder(id));
}

export function declineOwnerPreOrder(id: string, reason: string) {
  return postOwnerReservation(apiEndpoints.declineOwnerPreOrder(id), { reason });
}

export function markNoShowOwnerReservation(id: string) {
  return postOwnerReservation(apiEndpoints.markNoShowOwnerReservation(id));
}

export function checkInOwnerReservation(checkInToken: string) {
  return postOwnerReservation(apiEndpoints.ownerCheckIns, { checkInToken });
}

export function manuallyCheckInOwnerReservation(id: string) {
  return postOwnerReservation(apiEndpoints.checkInOwnerReservation(id));
}

export function seatOwnerReservation(id: string) {
  return postOwnerReservation(apiEndpoints.seatOwnerReservation(id));
}

export function completeOwnerReservation(id: string) {
  return postOwnerReservation(apiEndpoints.completeOwnerReservation(id));
}

/** The `OwnerDashboard.walkIn` message for a failed walk-in. */
export function walkInErrorKey(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 409) return "genericError";
  // shortcut: the backend has no error code here, only this message; switch to a code when it gets one.
  const body = error.body as { message?: unknown } | null | undefined;
  return body?.message === "No current service slot is available" ? "noSlotError" : "capacityError";
}

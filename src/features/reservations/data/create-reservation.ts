import { ApiError, apiFetch } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export type CreateReservationInput = {
  idempotencyKey: string;
  restaurantSlug: string;
  date: string;
  time: string;
  partySize: number;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  specialRequest?: string;
  preOrderNote?: string;
  preOrderItems?: { menuId: string; quantity: number }[];
};

export type CreateReservationResponse = {
  id: string;
  reference: string;
  restaurantSlug: string;
  date: string;
  time: string;
  partySize: number;
  status: "PENDING" | "CONFIRMED";
  requiresRestaurantConfirmation: boolean;
  managementToken?: string | null;
  createdAt: string;
};

export async function createReservation(
  input: CreateReservationInput,
): Promise<CreateReservationResponse> {
  const { idempotencyKey, ...body } = input;

  try {
    return await apiFetch<CreateReservationResponse>(
      apiEndpoints.reservations,
      {
        method: "POST",
        headers: { "Idempotency-Key": idempotencyKey },
        body: JSON.stringify(body),
      },
    );
  } catch (error) {
    const preOrderError = error instanceof ApiError ? toPreOrderError(error.body) : null;
    if (preOrderError) {
      throw new PreOrderRequestError(preOrderError);
    }
    if (error instanceof ApiError && error.status === 409) {
      throw new Error("This time is no longer available. Please choose another time.");
    }
    throw new Error("Unable to create the reservation. Please try again.");
  }
}

/** Translation key suffix under CustomerBooking.errors.preOrder. */
export type PreOrderErrorKind = "disabled" | "menuChanged" | "belowMinimum" | "invalidSelection";

const preOrderErrorKinds: Record<string, PreOrderErrorKind> = {
  PRE_ORDER_DISABLED: "disabled",
  PRE_ORDER_MENU_ITEM_NOT_FOUND: "menuChanged",
  PRE_ORDER_MENU_ITEM_UNAVAILABLE: "menuChanged",
  PRE_ORDER_CURRENCY_MISMATCH: "menuChanged",
  PRE_ORDER_BELOW_MIN_SUBTOTAL: "belowMinimum",
  PRE_ORDER_TOO_MANY_ITEMS: "invalidSelection",
  PRE_ORDER_DUPLICATE_MENU_ITEM: "invalidSelection",
  PRE_ORDER_INVALID_QUANTITY: "invalidSelection",
};

/** Backend pre-order errors arrive as 400/409 with a stable `code` in the body. */
function toPreOrderError(body: unknown): PreOrderErrorKind | null {
  const code = typeof body === "object" && body !== null && "code" in body ? body.code : null;
  return typeof code === "string" ? (preOrderErrorKinds[code] ?? null) : null;
}

export class PreOrderRequestError extends Error {
  constructor(public readonly kind: PreOrderErrorKind) {
    super(`Pre-order rejected: ${kind}`);
    this.name = "PreOrderRequestError";
  }
}

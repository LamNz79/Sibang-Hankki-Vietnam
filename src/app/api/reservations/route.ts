import { NextResponse } from "next/server";
import { apiEndpoints } from "@/lib/api/endpoints";

// The backend exempts this endpoint from CSRF tokens, so this proxy must refuse
// cross-site requests before forwarding the visitor's session cookie.
function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") !== "cross-site";
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Cross-site request rejected" }, { status: 403 });
  }
  // Requiring JSON forces a CORS preflight, so forms and no-cors fetches cannot reach here.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ error: "Content-Type must be application/json" }, { status: 415 });
  }

  const idempotencyKey = request.headers.get("Idempotency-Key");
  const cookie = request.headers.get("cookie");

  try {
    const response = await fetch(
      new URL(
        apiEndpoints.reservations,
        process.env.API_BASE_URL ?? "http://localhost:8080",
      ),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
          ...(cookie ? { cookie } : {}),
        },
        body: await request.text(),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );

    return new Response(await response.text(), {
      status: response.status,
      headers: {
        "Content-Type": response.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Reservation service unavailable" },
      { status: 502 },
    );
  }
}

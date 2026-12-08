import type { ReactNode } from "react";
import { requireRestaurantWorkspace } from "@/features/auth/data/server-session";

/** The venue tablet is signed in with an OWNER or STAFF account of the restaurant. */
export default async function VenueLayout({ children }: { children: ReactNode }) {
  await requireRestaurantWorkspace();
  return children;
}

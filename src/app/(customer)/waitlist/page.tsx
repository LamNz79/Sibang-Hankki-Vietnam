import { CustomerWaitlistScreen } from "@/features/waitlist";

// shortcut: prototype has one demo ticket per state; the real route is /waitlist/{entryId} from the call notification.
export default async function CustomerWaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return <CustomerWaitlistScreen entryId={status === "waiting" ? "demo-waiting" : "demo-called"} />;
}

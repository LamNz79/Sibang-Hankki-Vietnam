import { CustomerWaitlistScreen } from "@/features/waitlist";

export default async function CustomerWaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  return <CustomerWaitlistScreen status={status === "waiting" ? "waiting" : "called"} />;
}

import { CustomerWaitlistScreen } from "@/features/waitlist";

export default async function CustomerWaitlistEntryPage({ params }: { params: Promise<{ entryId: string }> }) {
  const { entryId } = await params;
  return <CustomerWaitlistScreen entryId={entryId} />;
}

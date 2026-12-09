import { notFound } from "next/navigation";
import { ApplyCouponScreen } from "@/features/coupons";

export default async function ApplyCouponPage({
  searchParams,
}: {
  searchParams: Promise<{ reservation?: string | string[] }>;
}) {
  const { reservation } = await searchParams;
  if (typeof reservation !== "string" || !reservation) notFound();
  return <ApplyCouponScreen reservationId={reservation} />;
}

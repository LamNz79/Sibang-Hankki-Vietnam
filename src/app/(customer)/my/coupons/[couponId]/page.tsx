import { CouponDetailScreen } from "@/features/coupons";

export default async function CouponDetailPage({ params }: { params: Promise<{ couponId: string }> }) {
  const { couponId } = await params;
  return <CouponDetailScreen couponId={couponId} />;
}

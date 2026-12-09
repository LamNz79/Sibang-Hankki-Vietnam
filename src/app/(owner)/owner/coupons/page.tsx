import { requireRestaurantOwner } from "@/features/auth/data/server-session";
import { OwnerCouponsScreen } from "@/features/coupons/components/owner-coupons-screen";

export default async function OwnerCouponsPage() {
  await requireRestaurantOwner();
  return <OwnerCouponsScreen />;
}

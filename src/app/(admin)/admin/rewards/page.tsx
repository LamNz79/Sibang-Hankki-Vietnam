import { AdminRewardProgramScreen } from "@/features/admin";
import { requireRestaurantOwner } from "@/features/auth/data/server-session";

export default async function AdminRewardsPage() {
  await requireRestaurantOwner();
  return <AdminRewardProgramScreen />;
}

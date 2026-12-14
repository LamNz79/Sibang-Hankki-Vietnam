import { requireRestaurantOwner } from "@/features/auth/data/server-session";
import { OwnerRewardProgramScreen } from "@/features/rewards/components/owner-reward-program-screen";

export default async function OwnerRewardsPage() {
  await requireRestaurantOwner();
  return <OwnerRewardProgramScreen />;
}

import type { OwnerCampaign } from "@/features/owner/types";

export const ownerCampaigns: OwnerCampaign[] = [
  {
    id: "campaign-001",
    name: "Weekday table benefit",
    status: "Active",
    detail: "7 days left",
    bookings: "86",
    color: "#198b79",
  },
  {
    id: "campaign-002",
    name: "Group dinner set",
    status: "Scheduled",
    detail: "Starts Jul 24",
    bookings: "42",
    color: "#9a6700",
  },
  {
    id: "campaign-003",
    name: "Regular guest thank-you",
    status: "Draft",
    detail: "138 eligible",
    bookings: "—",
    color: "#9aa7a2",
  },
];

"use client";

import { useQuery } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { rewardsApi } from "../data/rewards-api";

export function useMyRewards() {
  const locale = useLocale();
  return useQuery({
    queryKey: ["rewards", "mine", locale],
    queryFn: ({ signal }) => rewardsApi.getMyRewards({ locale, signal }),
  });
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BirthdayRuleCommand, RewardProgramCommand } from "../data/contract";
import { rewardsApi } from "../data/rewards-api";

const mine = ["rewards", "mine"] as const;

export function useMyRewards() {
  return useQuery({ queryKey: mine, queryFn: ({ signal }) => rewardsApi.myRewards(signal) });
}

export function useSetBirthDate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (birthDate: string) => rewardsApi.setBirthDate(birthDate),
    onSettled: () => queryClient.invalidateQueries({ queryKey: mine }),
  });
}

export function useRewardProgram() {
  return useQuery({ queryKey: ["rewards", "program"], queryFn: ({ signal }) => rewardsApi.ownerProgram(signal) });
}

export function useSaveRewardProgram() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (command: RewardProgramCommand) => rewardsApi.saveOwnerProgram(command),
    onSuccess: (program) => queryClient.setQueryData(["rewards", "program"], program),
  });
}

export function useBirthdayRule() {
  return useQuery({ queryKey: ["rewards", "birthday"], queryFn: ({ signal }) => rewardsApi.birthdayRule(signal) });
}

export function useSaveBirthdayRule() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (command: BirthdayRuleCommand) => rewardsApi.saveBirthdayRule(command),
    onSuccess: (rule) => queryClient.setQueryData(["rewards", "birthday"], rule),
  });
}

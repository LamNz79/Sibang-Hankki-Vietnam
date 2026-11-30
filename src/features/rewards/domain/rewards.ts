export type StampCard = {
  goalVisits: number;
  stamps: number;
};

/** One entry per slot: true = stamped. Out-of-range server values are clamped. */
export function stampSlots(card: StampCard): boolean[] {
  const filled = Math.max(0, Math.min(card.stamps, card.goalVisits));
  return Array.from({ length: card.goalVisits }, (_, index) => index < filled);
}

export function visitsRemaining(card: StampCard): number {
  return Math.max(0, card.goalVisits - Math.max(0, card.stamps));
}

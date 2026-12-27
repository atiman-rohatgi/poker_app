import { SMALLEST_CHIP } from "./pokerGame.ts";
import type { PlayerView } from "./types.ts";

/**
 * The total bet that adds a share of the pot, such as 0.5 for half. When there is a bet to
 * call, the call counts as part of the pot first, which is how pot-sized raises work.
 * The answer is always an allowed bet, or null when raising is not allowed.
 */
export function potBet(view: PlayerView, share: number): number | null {
  const legal = view.legalMoves;
  if (!legal?.raise) return null;
  const myBet = view.players.find(({ id }) => id === view.playerId)!.bet;
  const total = myBet + legal.callAmount + share * (view.pot + legal.callAmount);
  const rounded = Math.round(total / SMALLEST_CHIP) * SMALLEST_CHIP;
  return Math.max(legal.raise.min, Math.min(rounded, legal.raise.max));
}

import type { PlayerView } from "./types.ts";

export interface CallPrice {
  cost: number;
  /** What is already in the pot that this player could win. */
  toWin: number;
  /** How often a call has to win to break even, from 0 to 1. */
  chanceNeeded: number;
}

/** What calling costs and what it could win, or null when there is nothing to call. */
export function callPrice(view: PlayerView): CallPrice | null {
  const cost = view.legalMoves?.callAmount ?? 0;
  if (cost === 0) return null;
  const myBet = view.players.find(({ id }) => id === view.playerId)!.bet + cost;
  // With a short stack you can only win as much from each player as you put in yourself.
  const outOfReach = view.players.reduce((sum, { bet }) => sum + Math.max(0, bet - myBet), 0);
  const toWin = view.pot - outOfReach;
  return { cost, toWin, chanceNeeded: cost / (toWin + cost) };
}

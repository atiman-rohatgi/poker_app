import { BIG_BLIND, SMALLEST_CHIP } from "../game/pokerGame.ts";
import type { Move, PlayerView } from "../game/types.ts";

export const checkOrFold = (view: PlayerView): Move =>
  view.legalMoves!.canCheck ? { type: "check" } : { type: "fold" };

export const checkOrCall = (view: PlayerView): Move =>
  view.legalMoves!.canCheck ? { type: "check" } : { type: "call" };

/** Bets as close to `total` as the rules allow, or checks or calls when raising is not allowed. */
export function raiseTo(view: PlayerView, total: number): Move {
  const range = view.legalMoves!.raise;
  if (!range) return checkOrCall(view);
  const rounded = Math.round(total / SMALLEST_CHIP) * SMALLEST_CHIP;
  // Keeping back only a few chips makes no sense, so a bet that big goes all-in.
  const amount = rounded > range.max * 0.7 ? range.max : rounded;
  return { type: "raise", to: Math.max(range.min, Math.min(amount, range.max)) };
}

export const inBigBlinds = (dollars: number) => dollars / BIG_BLIND;

/** How many other players could still win this hand. */
export function opponentsLeft(view: PlayerView): number {
  return view.players.filter(
    ({ id, status }) => id !== view.playerId && (status === "playing" || status === "all-in"),
  ).length;
}

export function raisesThisRound(view: PlayerView): number {
  return view.history.filter(
    ({ street, type }) => street === view.street && (type === "bet" || type === "raise"),
  ).length;
}

export function myPlayer(view: PlayerView) {
  return view.players.find(({ id }) => id === view.playerId)!;
}

export function pick<T>(options: readonly T[], random: () => number): T {
  return options[Math.floor(random() * options.length)]!;
}

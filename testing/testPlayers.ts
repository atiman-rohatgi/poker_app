import { chooseMove } from "../src/bots/chooseMove.ts";
import { type Level, STYLES, type StyleName } from "../src/bots/profiles.ts";
import { potBet } from "../src/game/potBet.ts";
import type { Move, PlayerView } from "../src/game/types.ts";

/** Anything that picks a move from what one player can see. Real bots will fit this too. */
export type ChooseMove = (view: PlayerView, random: () => number) => Move;

/** Not real bots. They make odd moves on purpose, to push the rules into rare situations. */
export const TEST_PLAYERS = {
  /** Picks any legal move, with bets of any size. */
  random: (view, random) => {
    const { canFold, canCheck, raise } = view.legalMoves!;
    const roll = random();
    if (raise && roll < 0.25) return { type: "raise", to: betBetween(raise, random() ** 3) };
    if (canFold && roll < 0.45) return { type: "fold" };
    return canCheck ? { type: "check" } : { type: "call" };
  },

  /** Never folds and never raises. */
  caller: (view) => (view.legalMoves!.canCheck ? { type: "check" } : { type: "call" }),

  /** Goes all-in often, which creates side pots. */
  wild: (view, random) => {
    const { canFold, canCheck, raise } = view.legalMoves!;
    if (raise && random() < 0.2) return { type: "raise", to: raise.max };
    if (canFold && random() < 0.5) return { type: "fold" };
    return canCheck ? { type: "check" } : { type: "call" };
  },

  /** Makes the smallest raise it can, which creates long betting rounds. */
  nibbler: (view, random) => {
    const { canFold, canCheck, raise } = view.legalMoves!;
    if (raise && random() < 0.5) return { type: "raise", to: raise.min };
    if (canFold && random() < 0.4) return { type: "fold" };
    return canCheck ? { type: "check" } : { type: "call" };
  },

  /** Bets the pot whatever it holds, to see whether bots can be pushed around. */
  bully: (view) => {
    const total = potBet(view, 1);
    if (total !== null) return { type: "raise", to: total };
    return view.legalMoves!.canCheck ? { type: "check" } : { type: "call" };
  },
} satisfies Record<string, ChooseMove>;

/** Every player the scripts can use: the test players above, and bots such as "regular-solid". */
export const ALL_PLAYERS: Record<string, ChooseMove> = { ...TEST_PLAYERS };
for (const level of ["beginner", "regular"] satisfies Level[]) {
  for (const style of Object.keys(STYLES) as StyleName[]) {
    ALL_PLAYERS[`${level}-${style}`] = (view, random) => chooseMove(view, { level, style }, random);
  }
}

function betBetween({ min, max }: { min: number; max: number }, share: number): number {
  return min + Math.round(((max - min) * share) / 5) * 5;
}

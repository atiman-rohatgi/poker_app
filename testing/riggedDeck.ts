import { getCardCode } from "@pokertools/evaluator";
import type { Card } from "../src/game/types.ts";

export interface RiggedHand {
  /** Two cards per player, in seat order. */
  hands: [Card, Card][];
  /** Up to five shared cards. Anything left out is filled with unused cards. */
  board?: Card[];
}

/**
 * Returns a "random" function that makes the library's shuffle produce exactly these
 * cards, one entry per hand played.
 */
export function riggedRandom(...rigged: RiggedHand[]): () => number {
  const values = rigged.flatMap((hand) => [
    ...shuffleValuesFor(deckOrder(hand)),
    0, // The library uses one more number to name the hand.
  ]);
  let next = 0;
  return () => {
    const value = values[next++];
    if (value === undefined) throw new Error("The rigged deck has run out of hands.");
    return value;
  };
}

/** Cards are dealt one at a time around the table, with one card burned before each street. */
function deckOrder({ hands, board = [] }: RiggedHand): number[] {
  const wanted = [...hands.flat(), ...board].map(getCardCode);
  if (new Set(wanted).size !== wanted.length) throw new Error("A card was used twice.");
  const spare = Array.from({ length: 52 }, (_, code) => code).filter((c) => !wanted.includes(c));
  const take = () => spare.shift()!;
  const boardCodes = Array.from({ length: 5 }, (_, i) => (board[i] ? getCardCode(board[i]) : take()));

  return [
    ...hands.map(([first]) => getCardCode(first)),
    ...hands.map(([, second]) => getCardCode(second)),
    take(),
    ...boardCodes.slice(0, 3),
    take(),
    boardCodes[3]!,
    take(),
    boardCodes[4]!,
    ...spare,
  ];
}

function shuffleValuesFor(target: number[]): number[] {
  const deck = Array.from({ length: 52 }, (_, code) => code);
  const values: number[] = [];
  for (let i = 51; i > 0; i--) {
    const j = deck.indexOf(target[i]!);
    values.push((j + 0.5) / (i + 1));
    [deck[i], deck[j]] = [deck[j]!, deck[i]!];
  }
  return values;
}

/** Repeatable random numbers, so a failing run can be replayed from its seed. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

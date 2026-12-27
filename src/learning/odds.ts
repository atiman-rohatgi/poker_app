import { evaluate, getCardCode, HandRank, rank } from "@pokertools/evaluator";
import { startingHandRank, winChance } from "../bots/handStrength.ts";
import type { CallPrice } from "../game/callPrice.ts";
import type { Card } from "../game/types.ts";
import { HAND_RANKINGS } from "../table/handRankings.ts";

export interface HandChance {
  name: string;
  /** The chance of finishing with exactly this hand, from 0 to 1. All ten add up to 1. */
  chance: number;
  /** Whether this is the player's best hand right now. */
  current: boolean;
}

/** The library's order, best first. It counts a royal flush as a straight flush. */
const NAMES: Record<HandRank, string> = {
  [HandRank.StraightFlush]: "Straight flush",
  [HandRank.FourOfAKind]: "Four of a kind",
  [HandRank.FullHouse]: "Full house",
  [HandRank.Flush]: "Flush",
  [HandRank.Straight]: "Straight",
  [HandRank.ThreeOfAKind]: "Three of a kind",
  [HandRank.TwoPair]: "Two pair",
  [HandRank.OnePair]: "One pair",
  [HandRank.HighCard]: "High card",
};
const ROYAL_FLUSH_SCORE = 1;

function handName(cards: number[]): string {
  return evaluate(cards) === ROYAL_FLUSH_SCORE ? "Royal flush" : NAMES[rank(cards)];
}

/**
 * The chance of finishing with each hand, in the same order as the rankings. It tries every
 * possible turn and river, so the answer is exact. Null before the flop, when nearly
 * everything is still possible.
 */
export function handChances(myCards: Card[], board: Card[]): HandChance[] | null {
  if (board.length < 3) return null;
  const known = [...myCards, ...board].map(getCardCode);
  const unseen = Array.from({ length: 52 }, (_, code) => code).filter((c) => !known.includes(c));
  const counts = new Map<string, number>();
  let total = 0;
  const count = (cards: number[]) => {
    const name = handName(cards);
    counts.set(name, (counts.get(name) ?? 0) + 1);
    total++;
  };

  if (board.length === 3) {
    unseen.forEach((turn, i) => {
      for (const river of unseen.slice(i + 1)) count([...known, turn, river]);
    });
  } else if (board.length === 4) {
    for (const river of unseen) count([...known, river]);
  } else {
    count(known);
  }

  const now = handName(known);
  return HAND_RANKINGS.map(({ name }) => ({
    name,
    chance: (counts.get(name) ?? 0) / total,
    current: name === now,
  }));
}

/** Rounded for reading, without calling something certain or impossible when it is not. */
export function percent(chance: number): string {
  if (chance > 0 && chance < 0.01) return "Under 1%";
  if (chance > 0.99 && chance < 1) return "Over 99%";
  return `${Math.round(chance * 100)}%`;
}

/** Such as "Top 6% of starting hands". Weak hands count from the bottom instead. */
export function rateStartingHand(myCards: Card[]): string {
  const share = startingHandRank(myCards);
  const [side, amount] = share <= 0.5 ? ["Top", share] : ["Bottom", 1 - share];
  return `${side} ${Math.max(1, Math.round(amount * 100))}% of starting hands`;
}

let lastChance = { key: "", chance: 0 };

/**
 * The bots' estimate of the chance of winning, with more deals so it is within about a point.
 * It remembers the last answer, so the number does not wobble while the cards stay the same.
 */
export function steadyWinChance(myCards: Card[], board: Card[], opponents: number): number {
  const key = [...myCards, ...board, opponents].join();
  if (key !== lastChance.key) {
    lastChance = { key, chance: winChance(myCards, board, opponents, Math.random, 20_000) };
  }
  return lastChance.chance;
}

export type CallVerdict = "Worth it" | "Close" | "Not worth it";

/** The chance of winning is an estimate, so anything this near to break-even is too close to call. */
const CLOSE = 0.05;

export function judgeCall(chance: number, { chanceNeeded }: CallPrice): CallVerdict {
  if (Math.abs(chance - chanceNeeded) <= CLOSE) return "Close";
  return chance > chanceNeeded ? "Worth it" : "Not worth it";
}

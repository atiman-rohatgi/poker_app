import { evaluate, getCardCode } from "@pokertools/evaluator";
import type { Card } from "../game/types.ts";

const RANKS = "23456789TJQKA";

/**
 * Bill Chen's formula, a well-known quick score for two starting cards. Pairs, high cards,
 * matching suits and close ranks score more.
 */
function chenScore(high: number, low: number, suited: boolean): number {
  const value = (rank: number) => [10, 8, 7, 6][14 - rank] ?? rank / 2;
  if (high === low) return Math.max(5, value(high) * 2);
  const gap = high - low - 1;
  const gapPenalty = [0, 1, 2, 4][gap] ?? 5;
  const closeBonus = gap <= 1 && high < 12 ? 1 : 0;
  return value(high) + (suited ? 2 : 0) - gapPenalty + closeBonus;
}

/** For each kind of hand, the share of all deals that are at least as good. */
const HAND_RANKING = (() => {
  const kinds: { key: string; score: number; deals: number }[] = [];
  for (let high = 14; high >= 2; high--) {
    for (let low = high; low >= 2; low--) {
      for (const suited of high === low ? [false] : [true, false]) {
        // High cards settle ties, so the order is always the same.
        const score = chenScore(high, low, suited) + high / 100 + low / 10000;
        kinds.push({ key: kindOf(high, low, suited), score, deals: high === low ? 6 : suited ? 4 : 12 });
      }
    }
  }
  kinds.sort((a, b) => b.score - a.score);
  let deals = 0;
  return new Map(kinds.map((kind) => [kind.key, (deals += kind.deals) / 1326]));
})();

function kindOf(high: number, low: number, suited: boolean): string {
  return `${high}-${low}${suited ? "s" : ""}`;
}

/** How good two starting cards are: near 0 for aces, 1 for the worst hand. */
export function startingHandRank([a, b]: Card[]): number {
  const ranks = [a!, b!].map((card) => RANKS.indexOf(card[0]!) + 2).sort((x, y) => y - x);
  return HAND_RANKING.get(kindOf(ranks[0]!, ranks[1]!, a![1] === b![1]))!;
}

/**
 * Estimates the chance of winning by dealing out the unknown cards many times. The opponents'
 * cards are always random here; the bot never knows them. Ties count as a share of a win.
 */
export function winChance(
  myCards: Card[],
  board: Card[],
  opponents: number,
  random: () => number,
  deals = 600,
): number {
  const known = [...myCards, ...board].map(getCardCode);
  const deck = Array.from({ length: 52 }, (_, code) => code).filter((c) => !known.includes(c));
  const boardMissing = 5 - board.length;
  const needed = boardMissing + opponents * 2;
  const mine = [...known, ...Array<number>(boardMissing)];
  const theirs = Array<number>(7);
  let wins = 0;

  for (let deal = 0; deal < deals; deal++) {
    for (let i = 0; i < needed; i++) {
      const j = i + Math.floor(random() * (deck.length - i));
      [deck[i], deck[j]] = [deck[j]!, deck[i]!];
    }
    for (let i = 0; i < boardMissing; i++) mine[known.length + i] = deck[i]!;
    for (let i = 0; i < 5; i++) theirs[i] = mine[2 + i]!;

    // The library gives better hands lower scores.
    const myScore = evaluate(mine);
    let sharedBy = 1;
    for (let opponent = 0; opponent < opponents; opponent++) {
      theirs[5] = deck[boardMissing + opponent * 2]!;
      theirs[6] = deck[boardMissing + opponent * 2 + 1]!;
      const score = evaluate(theirs);
      if (score < myScore) {
        sharedBy = 0;
        break;
      }
      if (score === myScore) sharedBy++;
    }
    if (sharedBy > 0) wins += 1 / sharedBy;
  }
  return wins / deals;
}

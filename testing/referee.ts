import { BIG_BLIND, SMALL_BLIND, SMALLEST_CHIP } from "../src/game/pokerGame.ts";
import type { Card, HandResult } from "../src/game/types.ts";

/**
 * Works out how a hand should have ended without using the poker library, so the two
 * can be compared. Returns the problems found; an empty list means the hand was right.
 */
export function checkHand(result: HandResult): string[] {
  const problems: string[] = [];

  const cards = [...result.players.flatMap((player) => player.cards), ...result.board];
  if (new Set(cards).size !== cards.length) problems.push("The same card was dealt twice.");
  if (result.players.some((player) => player.cards.length !== 2)) {
    problems.push("A player did not get two cards.");
  }

  const total = (key: "startingStack" | "endingStack") =>
    result.players.reduce((sum, player) => sum + player[key], 0);
  if (total("startingStack") !== total("endingStack")) {
    problems.push(`Money changed from $${total("startingStack")} to $${total("endingStack")}.`);
  }

  const { stacks: expected, pots } = expectedPayouts(result);
  const describe = (list: ExpectedPot[]) =>
    list.map(({ amount, awards }) =>
      `$${amount}: ${[...awards].map(([id, won]) => `${id} $${won}`).sort().join(", ")}`,
    ).join("; ");
  const reported = result.pots.map(({ amount, winners }) => ({
    amount,
    awards: new Map(winners.map(({ playerId, amount: won }) => [playerId, won])),
  }));
  if (describe(reported) !== describe(pots)) {
    problems.push(`The pots were ${describe(reported)}, but should be ${describe(pots)}.`);
  }
  for (const player of result.players) {
    if (player.endingStack % SMALLEST_CHIP !== 0) {
      problems.push(`${player.name} has $${player.endingStack}, which chips cannot make.`);
    }
    if (player.endingStack !== expected.get(player.id)) {
      problems.push(
        `${player.name} ended with $${player.endingStack}, but should have $${expected.get(player.id)}.`,
      );
    }
  }
  return problems;
}

interface ExpectedPot {
  amount: number;
  /** What each winner gets from this pot. */
  awards: Map<string, number>;
}

function expectedPayouts(result: HandResult): { stacks: Map<string, number>; pots: ExpectedPot[] } {
  const paidIn = replayBets(result);
  // The part of the biggest bet that nobody matched goes back, and is not part of any pot.
  const [most, second] = [...paidIn.values()].sort((a, b) => b - a);
  for (const [id, amount] of paidIn) if (amount === most) paidIn.set(id, second!);

  const live = result.players.filter((player) => !player.folded);
  const seats = result.players.length;
  const leftOfButton = (seat: number) => (seat - result.buttonSeat - 1 + seats) % seats;
  const pots = splitIntoPots(paidIn, new Set(live.map(({ id }) => id))).map((pot): ExpectedPot => {
    const contenders = live.filter(({ id }) => pot.contenders.includes(id));
    if (contenders.length === 1) {
      return { amount: pot.amount, awards: new Map([[contenders[0]!.id, pot.amount]]) };
    }
    const scores = new Map(
      contenders.map(({ id, cards }) => [id, bestScore([...cards, ...result.board])]),
    );
    const best = Math.max(...scores.values());
    const winners = contenders
      .filter(({ id }) => scores.get(id) === best)
      .sort((a, b) => leftOfButton(a.seat) - leftOfButton(b.seat));

    const chips = pot.amount / SMALLEST_CHIP;
    const share = Math.floor(chips / winners.length);
    return {
      amount: pot.amount,
      awards: new Map(winners.map(({ id }, i) => [
        id, (share + (i < chips % winners.length ? 1 : 0)) * SMALLEST_CHIP,
      ])),
    };
  });

  const stacks = new Map(
    result.players.map(({ id, startingStack }) => [id, startingStack - (paidIn.get(id) ?? 0)]),
  );
  for (const { awards } of pots) {
    for (const [id, won] of awards) stacks.set(id, stacks.get(id)! + won);
  }
  return { stacks, pots };
}

/** Adds up what each player put in, starting from the blinds and following every move. */
function replayBets({ players, buttonSeat, history }: HandResult): Map<string, number> {
  const paidIn = new Map(players.map(({ id }) => [id, 0]));
  let bets = new Map<string, number>();
  let price = BIG_BLIND;
  let street = "preflop";

  const betUpTo = (id: string, target: number) => {
    const player = players.find((p) => p.id === id)!;
    const already = bets.get(id) ?? 0;
    const added = Math.min(target - already, player.startingStack - paidIn.get(id)!);
    bets.set(id, already + added);
    paidIn.set(id, paidIn.get(id)! + added);
  };

  const inSeat = (offset: number) => players[(buttonSeat + offset) % players.length]!.id;
  betUpTo(inSeat(1), SMALL_BLIND);
  betUpTo(inSeat(2), BIG_BLIND);

  for (const move of history) {
    if (move.street !== street) {
      street = move.street;
      bets = new Map();
      price = 0;
    }
    if (move.type === "call") betUpTo(move.playerId, price);
    if (move.type === "bet" || move.type === "raise") {
      betUpTo(move.playerId, move.amount);
      price = Math.max(price, move.amount);
    }
  }
  return paidIn;
}

function splitIntoPots(paidIn: Map<string, number>, live: Set<string>) {
  const pots: { amount: number; contenders: string[] }[] = [];
  const levels = [...new Set(paidIn.values())].filter((n) => n > 0).sort((a, b) => a - b);
  let previous = 0;
  for (const level of levels) {
    const payers = [...paidIn].filter(([, amount]) => amount >= level).map(([id]) => id);
    const contenders = payers.filter((id) => live.has(id));
    const amount = (level - previous) * payers.length;
    const last = pots.at(-1);
    if (last && last.contenders.join() === contenders.join()) last.amount += amount;
    else pots.push({ amount, contenders });
    previous = level;
  }
  return pots;
}

const RANKS = "23456789TJQKA";

/** The best score from any five of the cards. Higher is better; equal means a tie. */
export function bestScore(cards: Card[]): number {
  let best = 0;
  for (let skipA = 0; skipA < cards.length; skipA++) {
    for (let skipB = skipA + 1; skipB < cards.length; skipB++) {
      best = Math.max(best, scoreFive(cards.filter((_, i) => i !== skipA && i !== skipB)));
    }
  }
  return best;
}

function scoreFive(cards: Card[]): number {
  const ranks = cards.map((card) => RANKS.indexOf(card[0]!) + 2).sort((a, b) => b - a);
  const counts = new Map<number, number>();
  for (const rank of ranks) counts.set(rank, (counts.get(rank) ?? 0) + 1);

  // Pairs and better come first, then high cards, which is also the tie-break order.
  const groups = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const shape = groups.map(([, count]) => count).join("");
  let order = groups.map(([rank]) => rank);

  const flush = cards.every((card) => card[1] === cards[0]![1]);
  const lowStraight = ranks.join() === "14,5,4,3,2";
  const straight = shape === "11111" && (ranks[0]! - ranks[4]! === 4 || lowStraight);
  if (lowStraight) order = [5];

  const category = straight && flush ? 8
    : shape === "41" ? 7
    : shape === "32" ? 6
    : flush ? 5
    : straight ? 4
    : shape === "311" ? 3
    : shape === "221" ? 2
    : shape === "2111" ? 1
    : 0;

  return [0, 1, 2, 3, 4].reduce((score, i) => score * 15 + (order[i] ?? 0), category);
}

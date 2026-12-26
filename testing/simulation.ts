import { PokerGame } from "../src/game/pokerGame.ts";
import type { Card, HandResult, PlayerView } from "../src/game/types.ts";
import { bestScore, checkHand } from "./referee.ts";
import { seededRandom } from "./riggedDeck.ts";
import type { ChooseMove } from "./testPlayers.ts";

export interface SimulationOptions {
  hands: number;
  seed: number;
  /** One entry per seat. */
  players: { name: string; choose: ChooseMove }[];
  onHand?: (result: HandResult) => void;
}

export interface SimulationReport {
  handsPlayed: number;
  moves: number;
  /** Empty when every check passed. */
  problems: string[];
  endedByFold: number;
  showdowns: number;
  allInHands: number;
  sidePotHands: number;
  splitPotHands: number;
  buyIns: number;
  winningHands: Map<string, number>;
  /** How often each of the 52 cards was dealt to a player. */
  timesDealt: Map<Card, number>;
  players: { name: string; profit: number; handsWon: number }[];
}

const MAX_MOVES_PER_HAND = 2000;
const MAX_PROBLEMS = 20;

/** Plays hands without a screen and checks every one of them. */
export function simulate({ hands, seed, players, onHand }: SimulationOptions): SimulationReport {
  const shuffleRandom = seededRandom(seed);
  const moveRandom = seededRandom(seed + 1);
  const seats = players.map(({ name, choose }, i) => ({ id: `seat-${i + 1}`, name, choose }));
  const game = new PokerGame({
    players: seats.map(({ id, name }) => ({ id, name, isHuman: false })),
    random: shuffleRandom,
  });
  const totalBoughtIn = () => seats.reduce((sum, { id }) => sum + game.totalBoughtIn(id), 0);
  const startingBuyIns = totalBoughtIn();
  const handsWon = new Map(seats.map(({ id }) => [id, 0]));

  const report: SimulationReport = {
    handsPlayed: 0,
    moves: 0,
    problems: [],
    endedByFold: 0,
    showdowns: 0,
    allInHands: 0,
    sidePotHands: 0,
    splitPotHands: 0,
    buyIns: 0,
    winningHands: new Map(),
    timesDealt: new Map(),
    players: [],
  };

  for (let hand = 1; hand <= hands && report.problems.length < MAX_PROBLEMS; hand++) {
    const problem = (text: string) => report.problems.push(`Hand ${hand}: ${text}`);
    try {
      const views: PlayerView[] = [];
      game.startHand();

      for (let moves = 0; game.turn !== null; moves++) {
        if (moves > MAX_MOVES_PER_HAND) throw new Error("The hand never finished.");
        const seat = seats.find(({ id }) => id === game.turn)!;
        const view = game.viewFor(seat.id);
        views.push(view);

        const onTable = view.players.reduce((sum, { stack }) => sum + stack, view.pot);
        if (onTable !== totalBoughtIn()) {
          problem(`$${onTable} is on the table, but $${totalBoughtIn()} was paid in.`);
        }
        game.act(seat.id, seat.choose(view, moveRandom));
        report.moves++;
      }

      const result = game.lastResult!;
      checkHand(result).forEach(problem);
      findLeaks(views, result).forEach(problem);
      const stacks = result.players.reduce((sum, { endingStack }) => sum + endingStack, 0);
      if (stacks !== totalBoughtIn()) {
        problem(`Players hold $${stacks}, but $${totalBoughtIn()} was paid in.`);
      }
      recordStats(report, result);
      for (const { playerId } of result.winners) {
        handsWon.set(playerId, handsWon.get(playerId)! + 1);
      }
      onHand?.(result);
    } catch (error) {
      problem(error instanceof Error ? error.message : String(error));
      break; // The game may be stuck, so later hands would not mean anything.
    }
  }

  report.buyIns = (totalBoughtIn() - startingBuyIns) / 1000;
  report.players = seats.map(({ id, name }) => ({
    name,
    profit: game.stackOf(id) - game.totalBoughtIn(id),
    handsWon: handsWon.get(id)!,
  }));
  return report;
}

/** Looks for any card a player was shown during a hand that they should not have known. */
export function findLeaks(views: PlayerView[], result: HandResult): string[] {
  const leaks = new Set<string>();
  for (const view of views) {
    const me = result.players.find(({ id }) => id === view.playerId)!;
    const allowed = new Set([...me.cards, ...view.board]);
    // Searching the raw text finds a leaked card in any field, including ones added later.
    for (const [, card] of JSON.stringify(view).matchAll(/"([2-9TJQKA][shdc])"/g)) {
      if (!allowed.has(card!)) leaks.add(`${me.name} could see ${card}, a hidden card.`);
    }
    if (view.board.some((card, i) => card !== result.board[i])) {
      leaks.add(`${me.name} saw shared cards that did not match the final ones.`);
    }
  }
  return [...leaks];
}

function recordStats(report: SimulationReport, result: HandResult): void {
  const live = result.players.filter(({ folded }) => !folded);
  const paidIn = (id: string) => {
    const player = result.players.find((p) => p.id === id)!;
    const won = result.winners.find(({ playerId }) => playerId === id)?.amount ?? 0;
    return player.startingStack - player.endingStack + won;
  };

  report.handsPlayed++;
  if (live.length === 1) report.endedByFold++;
  else report.showdowns++;
  if (result.history.some(({ allIn }) => allIn)) report.allInHands++;
  if (live.length > 1 && new Set(live.map(({ id }) => paidIn(id))).size > 1) report.sidePotHands++;

  const count = <T>(map: Map<T, number>, key: T) => map.set(key, (map.get(key) ?? 0) + 1);
  // Side pots can have different winners, so only equally good hands are a real split.
  if (live.length > 1) {
    const scores = live
      .filter(({ id }) => result.winners.some(({ playerId }) => playerId === id))
      .map(({ cards }) => bestScore([...cards, ...result.board]));
    if (new Set(scores).size < scores.length) report.splitPotHands++;
  }
  const best = result.winners.find(({ handName }) => handName !== null);
  if (best) count(report.winningHands, best.handName!);
  for (const { cards } of result.players) for (const card of cards) count(report.timesDealt, card);
}

/**
 * Measures how uneven the dealing was. For 52 cards a fair shuffle averages about 51,
 * and going above 110 by chance is less likely than one in 200,000.
 */
export function dealingUnevenness(timesDealt: Map<Card, number>): number {
  const total = [...timesDealt.values()].reduce((sum, n) => sum + n, 0);
  const expected = total / 52;
  const seen = [...timesDealt.values()].reduce((sum, n) => sum + (n - expected) ** 2 / expected, 0);
  return seen + (52 - timesDealt.size) * expected;
}
export const MAX_UNEVENNESS = 110;

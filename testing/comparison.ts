import { PokerGame } from "../src/game/pokerGame.ts";
import { seededRandom } from "./riggedDeck.ts";
import { ALL_PLAYERS } from "./testPlayers.ts";

export interface ComparisonResult {
  name: string;
  /** Average dollars won per 100 hands. */
  perHundred: number;
  /** The true average is very likely within this many dollars of `perHundred`. */
  margin: number;
}

/**
 * Compares players fairly. Everyone starts every hand with $1,000, and each deal is replayed
 * until every player has had every seat with the same cards, so good cards even out.
 * `deals` counts different shuffles; each one is played once per seat.
 */
export function compare(names: string[], deals: number, seed: number): ComparisonResult[] {
  const seats = names.length;
  // One total per deal. The hands inside a deal share cards, so they are not independent.
  const totals = new Map(names.map((name) => [name, [] as number[]]));
  const playersNamed = (name: string) => names.filter((other) => other === name).length;

  for (let deal = 0; deal < deals; deal++) {
    const profit = new Map(names.map((name) => [name, 0]));
    for (let shift = 0; shift < seats; shift++) {
      const seated = names.map((_, seat) => names[(seat + shift) % seats]!);
      const game = new PokerGame({
        players: seated.map((name, seat) => ({ id: `seat-${seat}`, name, isHuman: false })),
        random: seededRandom(seed * 1_000_003 + deal),
      });
      const moveRandom = seededRandom(seed * 7_000_003 + deal * seats + shift);
      game.startHand();
      while (game.turn !== null) {
        const id = game.turn;
        const choose = ALL_PLAYERS[seated[Number(id.slice(5))]!]!;
        game.act(id, choose(game.viewFor(id), moveRandom));
      }
      seated.forEach((name, seat) => {
        profit.set(name, profit.get(name)! + game.stackOf(`seat-${seat}`) - 1000);
      });
    }
    for (const [name, total] of profit) totals.get(name)!.push(total / seats / playersNamed(name));
  }

  return [...totals].map(([name, results]) => {
    const mean = results.reduce((sum, n) => sum + n, 0) / deals;
    const variance = results.reduce((sum, n) => sum + (n - mean) ** 2, 0) / (deals - 1);
    return { name, perHundred: mean * 100, margin: 1.96 * Math.sqrt(variance / deals) * 100 };
  });
}

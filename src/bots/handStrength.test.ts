import { expect, test } from "vitest";
import { seededRandom } from "../../testing/riggedDeck.ts";
import { startingHandRank, winChance } from "./handStrength.ts";

const rank = (cards: string) => startingHandRank(cards.split(" "));
const chance = (mine: string, board: string, opponents: number) =>
  winChance(mine.split(" "), board ? board.split(" ") : [], opponents, seededRandom(1), 20000);

test("orders starting hands sensibly", () => {
  const bestToWorst = ["As Ah", "Ks Kh", "As Ks", "As Kh", "9s 8s", "Kh 7c", "7s 2h"].map(rank);
  expect(bestToWorst).toEqual([...bestToWorst].sort((a, b) => a - b));
  expect(rank("As Ah")).toBeCloseTo(6 / 1326);
  expect(rank("7s 2h")).toBeGreaterThan(0.9);
  expect(rank("Kh As")).toBe(rank("As Kh"));
});

// The expected numbers are standard published poker odds.
test("estimates known winning chances", () => {
  expect(chance("As Ah", "", 1)).toSatisfy((n: number) => Math.abs(n - 0.852) < 0.015);
  expect(chance("As Ah", "", 4)).toSatisfy((n: number) => Math.abs(n - 0.56) < 0.015);
  expect(chance("7s 2h", "", 1)).toSatisfy((n: number) => Math.abs(n - 0.346) < 0.015);
});

test("knows when it cannot lose, and when it can only tie", () => {
  expect(chance("As Ks", "Qs Js Ts 2h 3d", 3)).toBe(1);
  expect(chance("2c 3d", "As Ks Qs Js Ts", 1)).toBe(0.5);
});

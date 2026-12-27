import { expect, test } from "vitest";
import type { HandResult } from "../src/game/types.ts";
import { bestScore, checkHand } from "./referee.ts";
import { simulate } from "./simulation.ts";
import { TEST_PLAYERS } from "./testPlayers.ts";

const score = (cards: string) => bestScore(cards.split(" "));

test("ranks the hands in the right order", () => {
  const worstToBest = [
    "As Kd 9h 7c 5s 3d 2h", // high card
    "2s 2d Ah Kc 9s 7d 5h", // one pair
    "3s 3d 2h 2c As 9d 7h", // two pair
    "2s 2d 2h Ac Ks 9d 7h", // three of a kind
    "As 2d 3h 4c 5s 9d Kh", // straight, ace low
    "2s 3d 4h 5c 6s Ad Kh", // straight, six high
    "2s 4s 6s 8s 9s Ad Kh", // flush
    "2s 2d 2h 3c 3s Ad Kh", // full house
    "2s 2d 2h 2c 3s Ad Kh", // four of a kind
    "As 2s 3s 4s 5s Kd Kh", // straight flush
    "As Ks Qs Js Ts 2d 2h", // royal flush
  ].map(score);
  expect(worstToBest).toEqual([...worstToBest].sort((a, b) => a - b));
  expect(new Set(worstToBest).size).toBe(worstToBest.length);
});

test("uses the other cards to break ties, but only the best five", () => {
  expect(score("As Ad Kh 9c 7s 3d 2h")).toBeGreaterThan(score("Ah Ac Qh 9c 7s 3d 2h"));
  expect(score("As Ad Kh Qc Js 3d 2h")).toBe(score("Ah Ac Kd Qs Jc 5d 4h"));
});

test("notices when a hand is paid out wrongly", () => {
  const results: HandResult[] = [];
  const players = Object.entries(TEST_PLAYERS).map(([name, choose]) => ({ name, choose }));
  simulate({ hands: 100, seed: 7, players, onHand: (result) => results.push(result) });

  for (const result of results) {
    expect(checkHand(result)).toEqual([]);
    // Move one $5 chip from a winner to someone else. The total still adds up.
    const wrong = structuredClone(result);
    const winner = wrong.players.find(({ id }) => id === result.winners[0]!.playerId)!;
    winner.endingStack -= 5;
    wrong.players.find((player) => player !== winner)!.endingStack += 5;
    expect(checkHand(wrong)).toHaveLength(2);

    const wrongPot = structuredClone(result);
    wrongPot.pots[0]!.winners[0]!.playerId = "someone else";
    expect(checkHand(wrongPot)).toHaveLength(1);
  }
});

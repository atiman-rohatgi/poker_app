import { describe, expect, test } from "vitest";
import { bestScore } from "../../testing/referee.ts";
import { riggedRandom, seededRandom } from "../../testing/riggedDeck.ts";
import { callPrice } from "../game/callPrice.ts";
import { PokerGame } from "../game/pokerGame.ts";
import type { Card } from "../game/types.ts";
import { HAND_RANKINGS } from "../table/handRankings.ts";
import { handChances, judgeCall, percent, rateStartingHand, steadyWinChance } from "./odds.ts";

const DECK = [..."23456789TJQKA"].flatMap((rank) => [..."shdc"].map((suit) => rank + suit));
const chances = (cards: string, board: string) => {
  const list = handChances(cards.split(" "), board.split(" "))!;
  return Object.fromEntries(list.map(({ name, chance }) => [name, chance]));
};

describe("the chance of each hand", () => {
  // Standard published odds, worked out from the number of cards that help.
  test("matches known odds", () => {
    // Four to a flush on the flop: 9 of 47 cards, then 9 of 46.
    const flushDraw = chances("As 8s", "Ks 5s 2d");
    expect(flushDraw["Flush"]).toBeCloseTo(1 - (38 / 47) * (37 / 46), 6);
    // Three of a kind on the flop becomes a full house or better about a third of the time.
    const set = chances("7h 7c", "7d Ks 2s");
    expect(set["Full house"]! + set["Four of a kind"]!).toBeCloseTo(0.334, 3);
    // Four in a row on the turn: 8 of 46 cards.
    expect(chances("9h 8c", "7d 6s Kc 2h")["Straight"]).toBeCloseTo(8 / 46, 6);
  });

  test("agrees with the referee, which does not use the library", () => {
    const random = seededRandom(7);
    const names = [...HAND_RANKINGS].reverse().map(({ name }) => name);
    for (let round = 0; round < 6; round++) {
      const deck = DECK.map((card) => ({ card, order: random() }))
        .sort((a, b) => a.order - b.order)
        .map(({ card }) => card);
      const [cards, board, rest] = [deck.slice(0, 2), deck.slice(2, 5), deck.slice(5)];
      const counts = new Map<string, number>();
      for (const [i, turn] of rest.entries()) {
        for (const river of rest.slice(i + 1)) {
          const score = bestScore([...cards, ...board, turn, river]);
          const category = Math.floor(score / 15 ** 5);
          const royal = category === 8 && Math.floor(score / 15 ** 4) % 15 === 14;
          const name = names[royal ? 9 : category]!;
          counts.set(name, (counts.get(name) ?? 0) + 1);
        }
      }
      for (const { name, chance } of handChances(cards, board)!) {
        expect(chance * 1081).toBeCloseTo(counts.get(name) ?? 0, 6);
      }
    }
  });

  test("lists all ten in the ranking order, adds up to 1, and marks the current hand", () => {
    const list = handChances(["Ks", "Js"], ["Qs", "Td", "4s"])!;
    expect(list.map(({ name }) => name)).toEqual(HAND_RANKINGS.map(({ name }) => name));
    expect(list.reduce((sum, { chance }) => sum + chance, 0)).toBeCloseTo(1, 9);
    expect(list.filter(({ current }) => current).map(({ name }) => name)).toEqual(["High card"]);
    // Five different ranks cannot become a full house with only two cards to come.
    expect(list.find(({ name }) => name === "Full house")!.chance).toBe(0);
  });

  test("is certain on the river, and not offered before the flop", () => {
    expect(chances("As Ks", "Qs Js Ts 2h 3d")["Royal flush"]).toBe(1);
    expect(handChances(["As", "Ks"], [])).toBeNull();
  });
});

test("never rounds a small chance to nothing, or a big one to certain", () => {
  expect([0, 0.0009, 0.348, 0.996, 1].map(percent)).toEqual(["0%", "Under 1%", "35%", "Over 99%", "100%"]);
});

test("the chance of winning is steady, and follows the cards and the opponents", () => {
  const cards = ["7h", "7c"];
  const flop = ["Qs", "Td", "4s"];
  const againstOne = steadyWinChance(cards, flop, 1);
  expect(steadyWinChance(cards, flop, 1)).toBe(againstOne);
  // Worked out separately with 300,000 deals: 58.1% against one and 35.4% against two.
  expect(Math.abs(againstOne - 0.581)).toBeLessThan(0.02);
  expect(Math.abs(steadyWinChance(cards, flop, 2) - 0.354)).toBeLessThan(0.02);
});

test("rates starting hands from the top or the bottom", () => {
  expect(rateStartingHand(["As", "Ah"])).toBe("Top 1% of starting hands");
  expect(rateStartingHand(["7s", "2h"])).toBe("Bottom 1% of starting hands");
});

describe("the price of a call", () => {
  function facingABet(myStack: number, bet: number) {
    const game = new PokerGame({
      players: ["A", "B", "C", "D"].map((id) => ({
        id, name: id, isHuman: false, startingStack: id === "A" ? myStack : 1000,
      })),
      random: riggedRandom({ hands: [["2c", "3d"], ["4c", "5d"], ["6c", "8d"], ["As", "Ah"]] as [Card, Card][] }),
    });
    game.startHand();
    game.act("D", { type: "raise", to: bet });
    return game.viewFor("A");
  }

  test("counts everything in the pot when you can match the bet", () => {
    // $30 to win the $30 bet and $15 of blinds.
    expect(callPrice(facingABet(1000, 30))).toEqual({ cost: 30, toWin: 45, chanceNeeded: 30 / 75 });
  });

  test("leaves out money a short stack cannot win", () => {
    // With $100 left, only $100 of the $500 bet can be won, plus the blinds.
    expect(callPrice(facingABet(100, 500))).toEqual({ cost: 100, toWin: 115, chanceNeeded: 100 / 215 });
  });

  test("is judged as worth it, close or not worth it", () => {
    const price = { cost: 50, toWin: 150, chanceNeeded: 0.25 };
    expect([0.36, 0.28, 0.21, 0.12].map((chance) => judgeCall(chance, price))).toEqual([
      "Worth it", "Close", "Close", "Not worth it",
    ]);
  });
});

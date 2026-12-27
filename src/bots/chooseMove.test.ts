import { expect, test } from "vitest";
import { compare } from "../../testing/comparison.ts";
import { riggedRandom, seededRandom } from "../../testing/riggedDeck.ts";
import { simulate } from "../../testing/simulation.ts";
import { ALL_PLAYERS } from "../../testing/testPlayers.ts";
import { PokerGame } from "../game/pokerGame.ts";
import type { Card } from "../game/types.ts";
import { chooseMove } from "./chooseMove.ts";
import { CHARACTERS, type Level } from "./profiles.ts";

const LEVELS: Level[] = ["beginner", "regular"];

/** Seat D acts first, holding `cards`. */
function firstToAct(cards: [Card, Card]) {
  const game = new PokerGame({
    players: ["A", "B", "C", "D"].map((id) => ({ id, name: id, isHuman: false })),
    random: riggedRandom({ hands: [["2c", "3d"], ["4c", "5d"], ["6c", "8d"], cards] }),
  });
  game.startHand();
  return game.viewFor("D");
}

test.each(LEVELS)("%s bots only make legal moves and never see hidden cards", (level) => {
  const players = CHARACTERS.map(({ name, style }) => ({
    name,
    choose: ALL_PLAYERS[`${level}-${style}`]!,
  }));
  expect(simulate({ hands: 400, seed: 3, players }).problems).toEqual([]);
});

test.each(LEVELS)("%s bots play aces and fold the worst hand", (level) => {
  for (const { style } of CHARACTERS) {
    for (let seed = 0; seed < 20; seed++) {
      const move = (cards: [Card, Card]) =>
        chooseMove(firstToAct(cards), { level, style }, seededRandom(seed)).type;
      expect(move(["As", "Ah"])).not.toBe("fold");
      expect(move(["7s", "2h"])).toBe("fold");
    }
  }
});

test("Regular beats Beginner", () => {
  const players = ["regular-aggressive", ...Array<string>(3).fill("beginner-aggressive")];
  const [regular] = compare(players, 800, 1);
  expect(regular!.perHundred).toBeGreaterThan(0);
}, 20_000);

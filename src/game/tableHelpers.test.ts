import { describe, expect, test } from "vitest";
import { riggedRandom } from "../../testing/riggedDeck.ts";
import { PokerGame } from "./pokerGame.ts";
import { potBet } from "./potBet.ts";
import { beforeRunoutEnds, nextCardCount } from "./runout.ts";
import type { Move } from "./types.ts";

function table(...stacks: number[]) {
  const game = new PokerGame({
    players: ["A", "B", "C", "D"].map((id, i) => ({
      id, name: id, isHuman: false, startingStack: stacks[i] ?? 1000,
    })),
    random: riggedRandom({
      hands: [["As", "Ah"], ["Ks", "Kh"], ["Qs", "Qh"], ["Js", "Jh"]],
      board: ["2c", "7d", "9c", "3d", "4s"],
    }),
  });
  game.startHand();
  return game;
}
const raiseTo = (to: number): Move => ({ type: "raise", to });
const call: Move = { type: "call" };
const fold: Move = { type: "fold" };

describe("showing the last cards one by one", () => {
  test("hides the winner, the later cards and the winnings until the end", () => {
    const game = table(1000, 400);
    game.act("D", raiseTo(1000));
    game.act("A", call);
    game.act("B", call);
    game.act("C", fold);
    const final = game.viewFor("A");
    expect(final.board).toHaveLength(5);

    const early = beforeRunoutEnds(final, 3);
    expect(early.board).toEqual(["2c", "7d", "9c"]);
    expect(early.winners).toBeNull();
    expect(early.pots).toBeNull();
    expect(early.pot).toBe(2410);
    expect(early.players.map(({ stack }) => stack)).toEqual([0, 0, 990, 0]);
    // All-in hands are turned face up while the last cards are dealt.
    expect(early.players[3]!.shownCards).toEqual(["Js", "Jh"]);
  });

  test("goes from nothing to the flop, turn and river", () => {
    expect([0, 3, 4].map(nextCardCount)).toEqual([3, 4, 5]);
  });
});

describe("pot-sized bets", () => {
  test("count the call as part of the pot", () => {
    const game = table();
    game.act("D", raiseTo(30));
    // The pot is $45. Calling $30 makes it $75, so a pot raise goes to 30 + 75.
    expect(potBet(game.viewFor("A"), 1)).toBe(105);
    // Half of $75 is $37.50, and $67.50 rounds to the nearest $5.
    expect(potBet(game.viewFor("A"), 0.5)).toBe(70);
  });

  test("never go below the minimum or above your stack", () => {
    const game = table(60);
    game.act("D", raiseTo(30));
    expect(potBet(game.viewFor("A"), 0)).toBe(50);
    expect(potBet(game.viewFor("A"), 1)).toBe(60);
  });

  test("are not offered when it is not your turn", () => {
    expect(potBet(table().viewFor("A"), 1)).toBeNull();
  });
});

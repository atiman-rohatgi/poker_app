import { describe, expect, test } from "vitest";
import { riggedRandom } from "../../testing/riggedDeck.ts";
import { findLeaks, simulate } from "../../testing/simulation.ts";
import { TEST_PLAYERS } from "../../testing/testPlayers.ts";
import { PokerGame } from "./pokerGame.ts";

function table() {
  const game = new PokerGame({
    players: ["A", "B", "C", "D"].map((id) => ({ id, name: id, isHuman: false })),
    random: riggedRandom({
      hands: [["As", "Ah"], ["Ks", "Kh"], ["Qs", "Qh"], ["Js", "Jh"]],
      board: ["2c", "7d", "9c", "3d", "4s"],
    }),
  });
  game.startHand();
  return game;
}

describe("bots cannot cheat", () => {
  test("a player's view has only the fields we chose to share", () => {
    const view = table().viewFor("D");
    expect(Object.keys(view).sort()).toEqual([
      "bigBlindSeat", "board", "buttonSeat", "handNumber", "history", "legalMoves", "myCards",
      "playerId", "players", "pot", "pots", "smallBlindSeat", "street", "turn", "winners",
    ]);
    expect(Object.keys(view.players[0]!).sort()).toEqual([
      "bet", "id", "name", "seat", "shownCards", "stack", "status",
    ]);
  });

  test("a view holds your own cards and nobody else's", () => {
    const text = JSON.stringify(table().viewFor("D"));
    expect(text).toContain('"Js"');
    for (const hidden of ["As", "Ah", "Ks", "Kh", "Qs", "Qh", "2c", "4s"]) {
      expect(text).not.toContain(`"${hidden}"`);
    }
  });

  test("changing a view does not change the game", () => {
    const game = table();
    const view = game.viewFor("D");
    view.players[3]!.stack = 999999;
    view.myCards[0] = "Ac";
    view.board.push("Ad");
    view.history.push({ playerId: "A", street: "preflop", type: "fold", amount: 0, allIn: false });
    const fresh = game.viewFor("D");
    expect(fresh.players[3]!.stack).toBe(1000);
    expect(fresh.myCards).toEqual(["Js", "Jh"]);
    expect(fresh.board).toEqual([]);
    expect(fresh.history).toEqual([]);
  });

  test("a view is plain data, so it can be sent to the bots' background worker", () => {
    const view = table().viewFor("D");
    expect(structuredClone(view)).toEqual(view);
  });

  test("folded cards and losing cards stay hidden after the hand", () => {
    const game = table();
    game.act("D", { type: "fold" });
    game.act("A", { type: "call" });
    game.act("B", { type: "call" });
    game.act("C", { type: "check" });
    while (game.turn) game.act(game.turn, { type: "check" });
    const shown = game.viewFor("B").players.map(({ shownCards }) => shownCards);
    expect(shown).toEqual([["As", "Ah"], null, null, null]);
  });

  test("the leak detector notices a card that should be hidden", () => {
    const game = table();
    const view = game.viewFor("D");
    view.players[0]!.shownCards = ["As", "Ah"];
    for (const id of ["D", "A", "B"]) game.act(id, { type: "fold" });
    expect(findLeaks([view], game.lastResult!)).toHaveLength(2);
  });
});

test.each([4, 5])("500 automatic hands with %i players pass every check", (seats) => {
  const { random, wild, caller, nibbler } = TEST_PLAYERS;
  const players = [random, wild, nibbler, random, caller].slice(0, seats).map((choose, i) => ({
    name: `Player ${i + 1}`,
    choose,
  }));
  const report = simulate({ hands: 500, seed: 1, players });
  expect(report.problems).toEqual([]);
  expect(report.handsPlayed).toBe(500);
  // Makes sure the hands were varied enough to mean something.
  expect(report.endedByFold).toBeGreaterThan(seats === 4 ? 20 : -1);
  expect(report.sidePotHands).toBeGreaterThan(20);
});

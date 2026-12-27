import { describe, expect, test } from "vitest";
import { checkHand } from "../../testing/referee.ts";
import { riggedRandom } from "../../testing/riggedDeck.ts";
import { PokerGame } from "../game/pokerGame.ts";
import type { Card, Move } from "../game/types.ts";
import { winnerMessage } from "./winnerMessage.ts";

const fold: Move = { type: "fold" };
const check: Move = { type: "check" };
const call: Move = { type: "call" };
const raiseTo = (to: number): Move => ({ type: "raise", to });

/** The first player has the dealer button, and the next two post the blinds. */
function play(
  seats: [name: string, stack: number, cards: string][],
  board: string,
  moves: [string, Move][],
): string[] {
  const game = new PokerGame({
    players: seats.map(([name, startingStack]) => ({ id: name, name, isHuman: false, startingStack })),
    random: riggedRandom({
      hands: seats.map(([, , cards]) => cards.split(" ") as [Card, Card]),
      board: board.split(" "),
    }),
  });
  game.startHand();
  for (const [name, move] of moves) game.act(name, move);
  expect(checkHand(game.lastResult!)).toEqual([]);
  return winnerMessage(game.viewFor("You"));
}

/** Both players check on the turn and the river. */
const checkDown = (first: string, second: string): [string, Move][] =>
  [first, second, first, second].map((name) => [name, check]);

// The first two are hands the owner asked about on 2026-12-27.
test("a tie is one split pot, and says who gets the extra chip", () => {
  const lines = play(
    [
      ["You", 1000, "2h 2d"], ["Maya", 1000, "4d 9c"], ["Leo", 1000, "5d Qs"],
      ["Rosa", 1000, "4h 7h"], ["Sam", 1000, "Qh 3s"],
    ],
    "Ad 3h Js Tc Kc",
    [
      ["Rosa", call], ["Sam", call], ["You", call], ["Maya", fold], ["Leo", check],
      ["Leo", raiseTo(585)], ["Rosa", fold], ["Sam", call], ["You", fold],
      ...checkDown("Leo", "Sam"),
    ],
  );
  expect(lines).toEqual([
    "Split pot $1,215: Leo and Sam tie with a straight",
    "Extra $5 chip to Leo, first after the D button",
  ]);
});

test("different winners get a line for each pot", () => {
  const lines = play(
    [
      ["Rosa", 1405, "Ks 6c"], ["Sam", 680, "4c 7c"], ["You", 970, "9d Js"],
      ["Maya", 970, "2c 4d"], ["Leo", 975, "Qs Ad"],
    ],
    "4h Ac 8c Kc 6s",
    [
      ["Maya", call], ["Leo", call], ["Rosa", call], ["Sam", call], ["You", check],
      ["Sam", check], ["You", check], ["Maya", check], ["Leo", raiseTo(965)], ["Rosa", call],
      ["Sam", call], ["You", fold], ["Maya", fold],
    ],
  );
  expect(lines).toEqual([
    "Main pot $2,060: Sam wins with a flush",
    "Side pot $590: Rosa wins with two pair",
  ]);
});

describe("other endings", () => {
  const PAIRS = ["As Ah", "Ks Kh", "Qs Qh", "Js Jh"];
  const LOW = "2c 7d 9c 3d 4s";
  const STRAIGHT = "Tc Jd Qc Kd Ah";
  const seats = (names: string[], stacks: number[], cards = PAIRS) =>
    names.map((name, i): [string, number, string] => [name, stacks[i]!, cards[i]!]);
  const allIn: [string, Move][] = [
    ["Sam", raiseTo(1000)], ["You", call], ["Leo", call], ["Rosa", call],
  ];
  const NAMES = ["You", "Leo", "Rosa", "Sam"];

  test("several side pots are numbered", () => {
    expect(play(seats(NAMES, [100, 300, 600, 1000]), LOW, allIn)).toEqual([
      "Main pot $400: You win with a pair",
      "Side pot 1 $600: Leo wins with a pair",
      "Side pot 2 $600: Rosa wins with a pair",
    ]);
  });

  test("one player winning every pot is a single win", () => {
    expect(play(seats(NAMES, [1000, 300, 600, 1000]), LOW, allIn)).toEqual([
      "You win $2,900 with a pair",
    ]);
  });

  test("an even tie does not mention an extra chip", () => {
    const low = ["2s 2h", "3s 3h", "4s 4h", "5s 5h"];
    expect(play(seats(NAMES, [1000, 1000, 1000, 1000], low), STRAIGHT, allIn)).toEqual([
      "Split pot $4,000: You, Leo, Rosa and Sam tie with a straight",
    ]);
  });

  test("a side pot can be won because everyone else in it folded", () => {
    const moves: [string, Move][] = [
      ["Sam", raiseTo(100)], ["You", call], ["Leo", call], ["Rosa", call],
      ["Leo", raiseTo(50)], ["Rosa", call], ["Sam", call],
      ["Leo", check], ["Rosa", raiseTo(100)], ["Sam", fold], ["Leo", fold],
    ];
    expect(play(seats(NAMES, [100, 1000, 1000, 1000]), LOW, moves)).toEqual([
      "Main pot $400: You win with a pair",
      "Side pot $150: Rosa wins, everyone else in it folded",
    ]);
  });

  test("says when someone won because everyone else folded", () => {
    const moves: [string, Move][] = [["Sam", raiseTo(30)], ["You", fold], ["Leo", fold], ["Rosa", fold]];
    expect(play(seats(NAMES, [1000, 1000, 1000, 1000]), LOW, moves)).toEqual(["Sam wins $25, everyone else folded"]);
  });
});

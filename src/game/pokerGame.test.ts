import { describe, expect, test } from "vitest";
import { checkHand } from "../../testing/referee.ts";
import { type RiggedHand, riggedRandom } from "../../testing/riggedDeck.ts";
import { dealingUnevenness, MAX_UNEVENNESS } from "../../testing/simulation.ts";
import { IllegalMoveError, PokerGame } from "./pokerGame.ts";
import type { Move } from "./types.ts";

// Seats for the first hand: A has the dealer button, B the small blind, C the big blind.
const IDS = ["A", "B", "C", "D"];

function table(stacks: number[], ...hands: RiggedHand[]): PokerGame {
  return new PokerGame({
    players: IDS.map((id, i) => ({ id, name: id, isHuman: id === "A", startingStack: stacks[i]! })),
    random: riggedRandom(...hands),
  });
}

const FULL = [1000, 1000, 1000, 1000];
const fold: Move = { type: "fold" };
const check: Move = { type: "check" };
const call: Move = { type: "call" };
const raiseTo = (to: number): Move => ({ type: "raise", to });

function play(game: PokerGame, ...moves: [string, Move][]) {
  for (const [id, move] of moves) game.act(id, move);
}

function stacks(game: PokerGame) {
  return Object.fromEntries(IDS.map((id) => [id, game.stackOf(id)]));
}

const legal = (game: PokerGame) => game.viewFor(game.turn!).legalMoves!;

// Aces for A, kings for B, queens for C, jacks for D, and a board that helps nobody.
const BIG_PAIRS: RiggedHand = {
  hands: [["As", "Ah"], ["Ks", "Kh"], ["Qs", "Qh"], ["Js", "Jh"]],
  board: ["2c", "7d", "9c", "3d", "4s"],
};

describe("starting a hand", () => {
  test("posts $5 and $10 blinds, and the player after the big blind goes first", () => {
    const game = table(FULL, BIG_PAIRS);
    game.startHand();
    expect(stacks(game)).toEqual({ A: 1000, B: 995, C: 990, D: 1000 });
    expect(game.viewFor("A").pot).toBe(15);
    expect(game.turn).toBe("D");
  });

  test("the player left of the button goes first after the flop, and the button moves on", () => {
    const game = table(FULL, BIG_PAIRS, BIG_PAIRS);
    game.startHand();
    play(game, ["D", call], ["A", call], ["B", call], ["C", check]);
    expect(game.viewFor("A").board).toEqual(["2c", "7d", "9c"]);
    expect(game.turn).toBe("B");
    play(game, ["B", raiseTo(10)], ["C", fold], ["D", fold], ["A", fold]);
    game.startHand();
    expect(game.viewFor("A").buttonSeat).toBe(1);
  });

  test("everyone calling still lets the big blind raise", () => {
    const game = table(FULL, BIG_PAIRS);
    game.startHand();
    play(game, ["D", call], ["A", call], ["B", call]);
    expect(game.turn).toBe("C");
    expect(legal(game)).toEqual({
      canFold: false,
      canCheck: true,
      callAmount: 0,
      raise: { min: 20, max: 1000 },
    });
  });
});

describe("illegal moves are refused and change nothing", () => {
  test.each<[string, string, Move]>([
    ["acting out of turn", "A", call],
    ["checking when there is a bet", "D", check],
    ["a bet that is not in $5 steps", "D", raiseTo(33)],
    ["a raise below the minimum", "D", raiseTo(15)],
    ["betting more than you have", "D", raiseTo(1005)],
    ["a negative bet", "D", raiseTo(-50)],
    ["a bet that is not a number", "D", raiseTo(Number.NaN)],
  ])("%s", (_, id, move) => {
    const game = table(FULL, BIG_PAIRS);
    game.startHand();
    const before = game.viewFor("D");
    expect(() => game.act(id, move)).toThrow(IllegalMoveError);
    expect(game.viewFor("D")).toEqual(before);
  });

  test("acting after the hand is over, or dealing before it is", () => {
    const game = table(FULL, BIG_PAIRS);
    game.startHand();
    expect(() => game.startHand()).toThrow("not finished");
    play(game, ["D", fold], ["A", fold], ["B", fold]);
    expect(() => game.act("C", check)).toThrow(IllegalMoveError);
  });
});

describe("raising", () => {
  test("a raise must be at least as big as the last one", () => {
    const game = table(FULL, BIG_PAIRS);
    game.startHand();
    game.act("D", raiseTo(30));
    expect(legal(game).raise).toEqual({ min: 50, max: 1000 });
  });

  test("an all-in below the minimum raise does not let earlier players raise again", () => {
    const game = table([1000, 130, 1000, 1000], BIG_PAIRS);
    game.startHand();
    play(game, ["D", raiseTo(100)], ["A", call], ["B", raiseTo(130)]);
    expect(legal(game).raise).not.toBeNull(); // C has not acted yet.
    game.act("C", call);
    expect(game.turn).toBe("D");
    expect(legal(game)).toMatchObject({ callAmount: 30, raise: null });
  });

  test("you cannot raise when everyone else is already all-in", () => {
    const game = table([1000, 1000, 1000, 200], BIG_PAIRS);
    game.startHand();
    play(game, ["D", raiseTo(200)], ["A", fold], ["B", fold]);
    expect(legal(game)).toMatchObject({ callAmount: 190, raise: null });
  });
});

describe("all-ins and side pots", () => {
  test("each player can only win what they matched", () => {
    const game = table([100, 300, 600, 1000], BIG_PAIRS);
    game.startHand();
    play(game, ["D", raiseTo(1000)], ["A", call], ["B", call], ["C", call]);
    // Main pot 4 x $100 to the aces, then 3 x $200 to the kings, 2 x $300 to the queens.
    // D gets back the $400 that nobody could match.
    expect(stacks(game)).toEqual({ A: 400, B: 600, C: 600, D: 400 });
    expect(game.lastResult!.board).toHaveLength(5);
    expect(checkHand(game.lastResult!)).toEqual([]);
  });

  test("a bet nobody calls is returned", () => {
    const game = table(FULL, BIG_PAIRS);
    game.startHand();
    play(game, ["D", raiseTo(500)], ["A", fold], ["B", fold], ["C", fold]);
    expect(stacks(game)).toEqual({ A: 1000, B: 995, C: 990, D: 1015 });
  });

  test("a side pot goes to the last player left in it, even with a worse hand", () => {
    const game = table([100, 1000, 1000, 1000], BIG_PAIRS);
    game.startHand();
    play(game, ["D", raiseTo(100)], ["A", call], ["B", call], ["C", call]);
    play(game, ["B", raiseTo(50)], ["C", call], ["D", call]);
    play(game, ["B", check], ["C", raiseTo(100)], ["D", fold], ["B", fold]);
    // A wins the $400 main pot. C wins the $150 side pot without a showdown for it.
    expect(stacks(game)).toEqual({ A: 400, B: 850, C: 1000, D: 850 });
    expect(checkHand(game.lastResult!)).toEqual([]);
  });

  test("a blind posted with your last chips can still win its share", () => {
    const game = table([1000, 1000, 5, 1000], {
      ...BIG_PAIRS,
      hands: [["Ks", "Kh"], ["Qs", "Qh"], ["As", "Ah"], ["Js", "Jh"]],
    });
    game.startHand();
    play(game, ["D", call], ["A", call], ["B", call]);
    play(game, ["B", check], ["D", check], ["A", check]);
    play(game, ["B", check], ["D", check], ["A", check]);
    play(game, ["B", check], ["D", check], ["A", check]);
    // C wins $5 from each of the four players. A wins the $15 left over.
    expect(stacks(game)).toEqual({ A: 1005, B: 990, C: 20, D: 990 });
  });
});

describe("split pots", () => {
  // The board is a straight to the ace, so everyone still in ties.
  const TIE: RiggedHand = {
    hands: [["2s", "2h"], ["3s", "3h"], ["4s", "4h"], ["5s", "5h"]],
    board: ["Tc", "Jd", "Qc", "Kd", "Ah"],
  };
  const checkDown = (game: PokerGame, first: string, second: string) => {
    for (let street = 0; street < 3; street++) play(game, [first, check], [second, check]);
  };

  test("the odd $5 chip goes to the first winner left of the button", () => {
    const game = table(FULL, TIE);
    game.startHand();
    play(game, ["D", call], ["A", fold], ["B", fold], ["C", check]);
    checkDown(game, "C", "D");
    // The $25 pot splits into $15 and $10. C sits closer to the button's left.
    expect(stacks(game)).toEqual({ A: 1000, B: 995, C: 1005, D: 1000 });
  });

  test("the button is last in line for the odd chip", () => {
    const game = table(FULL, TIE);
    game.startHand();
    play(game, ["D", fold], ["A", call], ["B", fold], ["C", check]);
    checkDown(game, "C", "A");
    expect(stacks(game)).toEqual({ A: 1000, B: 995, C: 1005, D: 1000 });
  });
});

describe("the end of a hand", () => {
  test("names a royal flush", () => {
    const game = table(FULL, {
      hands: [["As", "Ks"], ["2h", "2d"], ["3h", "3d"], ["4h", "4d"]],
      board: ["Qs", "Js", "Ts", "8c", "9d"],
    });
    game.startHand();
    play(game, ["D", raiseTo(1000)], ["A", call], ["B", fold], ["C", fold]);
    expect(game.lastResult!.winners).toMatchObject([{ playerId: "A", handName: "Royal Flush" }]);
  });

  test("the result keeps everyone's cards, including players who folded", () => {
    const game = table(FULL, BIG_PAIRS);
    game.startHand();
    expect(game.lastResult).toBeNull();
    play(game, ["D", fold], ["A", fold], ["B", fold]);
    expect(game.lastResult!.players.map(({ cards }) => cards)).toEqual(BIG_PAIRS.hands);
    expect(game.lastResult!.winners).toEqual([
      { playerId: "C", amount: 10, handName: null, bestCards: null },
    ]);
  });
});

describe("buying in", () => {
  // Queens beat jacks, sevens and sixes, so C wins everything.
  const C_WINS: RiggedHand = {
    hands: [["7s", "7h"], ["6s", "6h"], ["Qs", "Qh"], ["Js", "Jh"]],
    board: ["2c", "8d", "9c", "3d", "4s"],
  };
  const everyoneAllIn = (game: PokerGame) => {
    game.startHand();
    play(game, ["D", raiseTo(1000)], ["A", call], ["B", call], ["C", call]);
  };

  test("a human must choose to buy in, while bots do it themselves", () => {
    const game = table(FULL, C_WINS, C_WINS);
    everyoneAllIn(game);
    expect(stacks(game)).toEqual({ A: 0, B: 0, C: 4000, D: 0 });

    expect(() => game.startHand()).toThrow("needs to buy in");
    game.buyIn("A");
    game.startHand();
    // B now has the button, C the small blind and D the big blind.
    expect(stacks(game)).toEqual({ A: 1000, B: 1000, C: 3995, D: 990 });
    expect(IDS.map((id) => game.totalBoughtIn(id))).toEqual([2000, 2000, 1000, 2000]);
  });

  test("is refused during a hand, even after going all-in", () => {
    const game = table(FULL, C_WINS);
    game.startHand();
    play(game, ["D", fold], ["A", raiseTo(1000)]);
    expect(game.stackOf("A")).toBe(0);
    expect(() => game.buyIn("A")).toThrow("between hands");
  });

  test("is refused while you still have chips", () => {
    const game = table([5, 1000, 1000, 1000]);
    expect(() => game.buyIn("A")).toThrow("run out of chips");
  });
});

test("the real shuffle deals every card about equally often", () => {
  const game = new PokerGame({
    players: IDS.map((id) => ({ id, name: id, isHuman: false })),
  });
  const timesDealt = new Map<string, number>();
  for (let hand = 0; hand < 2000; hand++) {
    game.startHand();
    while (game.turn) game.act(game.turn, legal(game).canFold ? fold : check);
    for (const card of game.lastResult!.players.flatMap(({ cards }) => cards)) {
      timesDealt.set(card, (timesDealt.get(card) ?? 0) + 1);
    }
  }
  expect(dealingUnevenness(timesDealt)).toBeLessThan(MAX_UNEVENNESS);
});

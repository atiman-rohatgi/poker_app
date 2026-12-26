import type { Card, HandResult, PastMove } from "../src/game/types.ts";

const SUITS: Record<string, string> = { s: "♠", h: "♥", d: "♦", c: "♣" };
const STREETS = { preflop: "Before the flop", flop: "Flop", turn: "Turn", river: "River" } as const;
const CARDS_OUT = { preflop: 0, flop: 3, turn: 4, river: 5 } as const;

/** Writes a finished hand out in plain English. */
export function describeHand(result: HandResult): string {
  const name = (id: string) => result.players.find((player) => player.id === id)!.name;
  const seats = result.players.length;
  const lines = [`Hand ${result.handNumber}`];

  for (const { seat, name, cards, startingStack } of result.players) {
    const offset = (seat - result.buttonSeat + seats) % seats;
    const role = ["dealer button", "small blind", "big blind"][offset];
    lines.push(`  ${name}: ${show(cards)}, $${startingStack}${role ? ` (${role})` : ""}`);
  }

  for (const street of ["preflop", "flop", "turn", "river"] as const) {
    const moves = result.history.filter((move) => move.street === street);
    const cards = result.board.slice(0, CARDS_OUT[street]);
    if (moves.length === 0 && (street === "preflop" || cards.length < CARDS_OUT[street])) continue;
    const table = cards.length > 0 ? ` [${show(cards)}]` : "";
    const text = moves.map((move) => `${name(move.playerId)} ${describeMove(move)}`).join(", ");
    lines.push(`  ${STREETS[street]}${table}: ${text || "no more betting"}`);
  }

  for (const { playerId, amount, handName } of result.winners) {
    const how = handName ? `with ${handName.toLowerCase()}` : "because everyone else folded";
    lines.push(`  ${name(playerId)} collects $${amount} ${how}`);
  }
  return lines.join("\n");
}

function describeMove({ type, amount, allIn }: PastMove): string {
  const words = {
    fold: "folds",
    check: "checks",
    call: `calls $${amount}`,
    bet: `bets $${amount}`,
    raise: `raises to $${amount}`,
  }[type];
  return allIn ? `${words} (all-in)` : words;
}

function show(cards: Card[]): string {
  return cards.map((card) => card[0]!.replace("T", "10") + SUITS[card[1]!]).join(" ");
}

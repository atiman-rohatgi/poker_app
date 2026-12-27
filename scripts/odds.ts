/**
 * Shows the odds for any hand, the same way the game works them out.
 *
 *   npm run odds -- --cards Ks,Js
 *   npm run odds -- --cards Ks,Js --board Qs,Td,4s --opponents 2
 *   npm run odds -- --cards Ks,Js --board Qs,Td,4s --opponents 2 --pot 150 --call 50
 *
 * Cards are a rank (2-9, T, J, Q, K, A) and a suit (s, h, d, c). `--pot` includes the bet.
 */
import { parseArgs } from "node:util";
import { winChance } from "../src/bots/handStrength.ts";
import { handChances, judgeCall, rateStartingHand } from "../src/learning/odds.ts";

const { values } = parseArgs({
  options: {
    cards: { type: "string", default: "" },
    board: { type: "string", default: "" },
    opponents: { type: "string", default: "1" },
    pot: { type: "string" },
    call: { type: "string" },
  },
});
const split = (text: string) => (text ? text.split(",").map((card) => card.trim()) : []);
const cards = split(values.cards);
const board = split(values.board);
const opponents = Number(values.opponents);
const [toWin, cost] = [Number(values.pot), Number(values.call)];

const all = [...cards, ...board];
if (cards.length !== 2 || ![0, 3, 4, 5].includes(board.length)) {
  fail("Give two --cards, and 0, 3, 4 or 5 cards for the --board.");
}
if (all.some((card) => !/^[2-9TJQKA][shdc]$/.test(card)) || new Set(all).size !== all.length) {
  fail("Write each card once, as a rank and a suit, such as Ks or Td.");
}
if (![1, 2, 3, 4].includes(opponents)) fail("--opponents must be from 1 to 4.");
if (values.call && !(cost > 0 && toWin > 0)) fail("--call needs a --pot, both above 0.");

const percent = (n: number) => (n > 0 && n < 0.01 ? "under 1%" : `${Math.round(n * 100)}%`);
console.log(`\n${rateStartingHand(cards)}\n`);
for (const { name, chance, current } of handChances(cards, board) ?? []) {
  console.log(`  ${name.padEnd(16)} ${(chance === 0 ? "-" : percent(chance)).padStart(8)}${current ? "   you have this now" : ""}`);
}

const chance = winChance(cards, board, opponents, Math.random, 50_000);
console.log(`\nChance of winning: ${percent(chance)} against ${opponents} with random cards`);
if (values.call) {
  const chanceNeeded = cost / (toWin + cost);
  const verdict = judgeCall(chance, { cost, toWin, chanceNeeded });
  console.log(`Chance needed: ${percent(chanceNeeded)}, to call $${cost} and win $${toWin}\n${verdict}`);
}

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

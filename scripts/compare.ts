/**
 * Plays bots against each other to see which ones win.
 *
 *   npm run compare
 *   npm run compare -- --deals 5000 --players regular-solid,beginner-solid,beginner-loose,beginner-cautious
 */
import { parseArgs } from "node:util";
import { isMainThread, parentPort, Worker, workerData } from "node:worker_threads";
import { STYLES } from "../src/bots/profiles.ts";
import { compare, type ComparisonResult } from "../testing/comparison.ts";
import { ALL_PLAYERS } from "../testing/testPlayers.ts";

/** Enough to be quick, while leaving the laptop free for other things. */
const TABLES_AT_ONCE = 4;

// Each table is played in its own copy of this file, started further down.
if (!isMainThread) {
  const { players, deals, seed } = workerData;
  parentPort!.postMessage(compare(players, deals, seed));
  process.exit();
}

const { values } = parseArgs({
  options: {
    deals: { type: "string", default: "2000" },
    seed: { type: "string", default: "1" },
    players: { type: "string" },
  },
});
const deals = Number(values.deals);
const seed = Number(values.seed);
const names = values.players?.split(",");
if (!Number.isInteger(deals) || deals < 2 || !Number.isInteger(seed)) {
  console.error("--deals must be a whole number of at least 2, and --seed a whole number.");
  process.exit(2);
}
if (names && (names.length < 4 || names.length > 5 || names.some((name) => !(name in ALL_PLAYERS)))) {
  console.error(`Give 4 or 5 players from: ${Object.keys(ALL_PLAYERS).join(", ")}.`);
  process.exit(2);
}

const styles = Object.keys(STYLES);
const tables: [string, string[]][] = names
  ? [["Your table", names]]
  : [
      ...styles.map((style): [string, string[]] => [
        `One Regular against three Beginners, all ${style}`,
        [`regular-${style}`, ...Array<string>(3).fill(`beginner-${style}`)],
      ]),
      ["One Regular against the four Beginner characters", ["regular-solid", ...styles.map((s) => `beginner-${s}`)]],
      ["One Beginner against the four Regular characters", ["beginner-solid", ...styles.map((s) => `regular-${s}`)]],
      ["The four Beginner characters", styles.map((s) => `beginner-${s}`)],
      ["The four Regular characters", styles.map((s) => `regular-${s}`)],
      ["One Regular against players who only call", ["regular-solid", "caller", "caller", "caller"]],
      ["One Beginner against players who only call", ["beginner-solid", "caller", "caller", "caller"]],
      ["One Regular against players who often go all-in", ["regular-solid", "wild", "wild", "wild"]],
      ["A bully who always bets the pot, against Regulars", ["bully", ...Array<string>(3).fill("regular-solid")]],
      ["A bully who always bets the pot, against Beginners", ["bully", ...Array<string>(3).fill("beginner-solid")]],
    ];

const money = (n: number) => `${n < 0 ? "-" : "+"}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
console.log("Average won or lost per player, per 100 hands. The ± shows how much of that could be luck.");

const playTable = (players: string[]) =>
  new Promise<ComparisonResult[]>((resolve, reject) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: { players, deals, seed } });
    worker.once("message", resolve);
    worker.once("error", reject);
  });

const waiting = [...tables.entries()];
const results: ComparisonResult[][] = [];
await Promise.all(
  Array.from({ length: TABLES_AT_ONCE }, async () => {
    for (let next = waiting.shift(); next; next = waiting.shift()) {
      const [index, [, players]] = next;
      results[index] = await playTable(players);
    }
  }),
);

for (const [index, [title, players]] of tables.entries()) {
  console.log(`\n${title} (${(deals * players.length).toLocaleString("en-US")} hands)`);
  for (const { name, perHundred, margin } of results[index]!) {
    console.log(`  ${name.padEnd(22)} ${money(perHundred).padStart(8)}  ± $${Math.round(margin).toLocaleString("en-US")}`);
  }
}

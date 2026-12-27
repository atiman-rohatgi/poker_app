/**
 * Plays thousands of hands without a screen and checks each one.
 *
 *   npm run simulate
 *   npm run simulate -- --hands 50000 --players random,caller,wild,nibbler --show 3
 *   npm run simulate -- --players beginner-cautious,regular-aggressive,regular-solid,beginner-loose
 *   npm run simulate -- --seed 42        (replays the same hands)
 */
import { parseArgs } from "node:util";
import { describeHand } from "../testing/describeHand.ts";
import { dealingUnevenness, MAX_UNEVENNESS, simulate } from "../testing/simulation.ts";
import { ALL_PLAYERS } from "../testing/testPlayers.ts";

const { values } = parseArgs({
  options: {
    hands: { type: "string", default: "10000" },
    seed: { type: "string", default: String(Math.floor(Math.random() * 1_000_000)) },
    players: { type: "string", default: "random,wild,nibbler,random,wild" },
    show: { type: "string", default: "0" },
  },
});

const names = values.players.split(",");
const unknown = names.filter((name) => !(name in ALL_PLAYERS));
const [hands, seed, show] = [values.hands, values.seed, values.show].map(Number) as [number, number, number];
if (unknown.length > 0 || names.length < 4 || names.length > 5) {
  fail(`Give 4 or 5 players from: ${Object.keys(ALL_PLAYERS).join(", ")}.`);
}
if (![hands, seed, show].every((n) => Number.isInteger(n) && n >= 0) || hands === 0) {
  fail("--hands, --seed and --show must be whole numbers, and --hands at least 1.");
}

const players = names.map((name, i) => ({
  name: `${name} ${i + 1}`,
  choose: ALL_PLAYERS[name]!,
}));

let shown = 0;
const started = performance.now();
const report = simulate({
  hands,
  seed,
  players,
  onHand: (result) => {
    if (shown++ < show) console.log(`${describeHand(result)}\n`);
  },
});
const seconds = (performance.now() - started) / 1000;

const unevenness = dealingUnevenness(report.timesDealt);
// The test needs enough cards to mean anything.
if (report.handsPlayed >= 500 && unevenness > MAX_UNEVENNESS) {
  report.problems.push(`The shuffle looks unfair (score ${unevenness.toFixed(0)}).`);
}

const share = (n: number) =>
  `${n.toLocaleString("en-US")} (${((100 * n) / report.handsPlayed).toFixed(1)}%)`;

console.log(`Played ${report.handsPlayed.toLocaleString("en-US")} hands and ${report.moves.toLocaleString("en-US")} moves in ${seconds.toFixed(1)}s (seed ${seed})`);
console.log(`
  Ended by folding   ${share(report.endedByFold)}
  Showdowns          ${share(report.showdowns)}
  With an all-in     ${share(report.allInHands)}
  With side pots     ${share(report.sidePotHands)}
  With a split pot   ${share(report.splitPotHands)}
  Extra buy-ins      ${report.buyIns.toLocaleString("en-US")}
  Shuffle score      ${unevenness.toFixed(0)} (fair is about 51, above ${MAX_UNEVENNESS} is suspicious)`);

console.log("\nWinning hands at showdown");
for (const [hand, count] of [...report.winningHands].sort((a, b) => b[1] - a[1])) {
  console.log(`  ${hand.padEnd(18)} ${share(count)}`);
}

console.log("\nPlayers");
for (const { name, profit, handsWon } of report.players) {
  const perHundred = Math.round((100 * profit) / report.handsPlayed);
  const money = `${perHundred < 0 ? "-" : "+"}$${Math.abs(perHundred).toLocaleString("en-US")}`;
  console.log(`  ${name.padEnd(18)} ${money.padStart(8)} per 100 hands, won ${share(handsWon)}`);
}

if (report.problems.length === 0) {
  console.log("\nPASSED: every hand was checked and no problems were found.");
} else {
  console.log(`\nFAILED: ${report.problems.length} problem(s)`);
  for (const problem of report.problems) console.log(`  ${problem}`);
  process.exitCode = 1;
}

function fail(message: string): never {
  console.error(message);
  process.exit(2);
}

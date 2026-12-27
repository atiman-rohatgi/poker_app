/**
 * Made-up moments for judging the look of the table. Step 4 replaces these with a real game.
 * They are played on the real engine with a fixed deck, so the numbers always add up.
 */
import { riggedRandom } from "../../testing/riggedDeck.ts";
import { PokerGame } from "../game/pokerGame.ts";
import type { HandResult, Move, PlayerView } from "../game/types.ts";

export interface Scene {
  name: string;
  view: PlayerView;
  result: HandResult | null;
}

const YOU = { id: "you", name: "You", isHuman: true };
const bot = (name: string) => ({ id: name.toLowerCase(), name, isHuman: false });

function scene(name: string, game: PokerGame, moves: [string, Move][]): Scene {
  game.startHand();
  for (const [id, move] of moves) game.act(id, move);
  return { name, view: game.viewFor("you"), result: game.lastResult };
}

const fourBots = () =>
  new PokerGame({
    players: [YOU, bot("Maya"), bot("Leo"), bot("Rosa"), bot("Sam")],
    random: riggedRandom({
      hands: [["Ah", "Qh"], ["Ts", "9s"], ["8d", "4c"], ["Ks", "Kd"], ["Jc", "5d"]],
      board: ["Kh", "7c", "2h", "9h", "3s"],
    }),
  });

const threeBots = () =>
  new PokerGame({
    players: [
      { ...YOU, startingStack: 1385 },
      { ...bot("Maya"), startingStack: 640 },
      { ...bot("Leo"), startingStack: 1210 },
      { ...bot("Rosa"), startingStack: 765 },
    ],
    random: riggedRandom({
      hands: [["Td", "Tc"], ["As", "Kc"], ["Jd", "Jh"], ["6s", "5s"]],
      board: ["Ac", "Ts", "4d"],
    }),
  });

const fold: Move = { type: "fold" };
const check: Move = { type: "check" };
const call: Move = { type: "call" };
const raiseTo = (to: number): Move => ({ type: "raise", to });

const beforeFlop: [string, Move][] = [["rosa", raiseTo(30)], ["sam", fold]];
const turnCard: [string, Move][] = [
  ...beforeFlop, ["you", call], ["maya", call], ["leo", fold],
  ["maya", check], ["rosa", raiseTo(60)], ["you", call], ["maya", fold],
  ["rosa", check],
];
const waiting: [string, Move][] = [...turnCard, ["you", raiseTo(135)]];
const finished: [string, Move][] = [
  ...waiting, ["rosa", call], ["rosa", check], ["you", raiseTo(300)], ["rosa", call],
];

export const SCENES: Scene[] = [
  scene("Before the flop", fourBots(), beforeFlop),
  scene("Free to check", fourBots(), turnCard),
  scene("Waiting for a bot", fourBots(), waiting),
  scene("Hand over", fourBots(), finished),
  scene("3 bots, one all-in", threeBots(), [
    ["rosa", call], ["you", raiseTo(45)], ["maya", call], ["leo", call], ["rosa", fold],
    ["maya", raiseTo(595)], ["leo", call],
  ]),
];

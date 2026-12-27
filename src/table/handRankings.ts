import type { Card } from "../game/types.ts";

export interface HandRanking {
  name: string;
  meaning: string;
  /** The cards that make the hand come first. */
  example: Card[];
  /** How many of the example cards make the hand. The rest only fill it up to five. */
  used: number;
}

/** Every poker hand, best first. */
export const HAND_RANKINGS: HandRanking[] = [
  { name: "Royal flush", meaning: "10 to ace, all one suit", example: ["As", "Ks", "Qs", "Js", "Ts"], used: 5 },
  { name: "Straight flush", meaning: "Five in a row, all one suit", example: ["9h", "8h", "7h", "6h", "5h"], used: 5 },
  { name: "Four of a kind", meaning: "Four cards that match", example: ["Qs", "Qh", "Qd", "Qc", "7s"], used: 4 },
  { name: "Full house", meaning: "Three of a kind and a pair", example: ["Js", "Jh", "Jd", "8c", "8s"], used: 5 },
  { name: "Flush", meaning: "Any five of one suit", example: ["Kd", "Jd", "8d", "6d", "3d"], used: 5 },
  { name: "Straight", meaning: "Five in a row, any suits", example: ["Ts", "9h", "8c", "7d", "6s"], used: 5 },
  { name: "Three of a kind", meaning: "Three cards that match", example: ["7s", "7h", "7c", "Kd", "2s"], used: 3 },
  { name: "Two pair", meaning: "Two different pairs", example: ["As", "Ad", "9c", "9h", "4s"], used: 4 },
  { name: "One pair", meaning: "Two cards that match", example: ["Th", "Tc", "Ks", "6d", "3h"], used: 2 },
  { name: "High card", meaning: "Your highest card counts", example: ["Ac", "Jh", "8s", "5d", "2c"], used: 1 },
];

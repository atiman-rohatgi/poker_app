export type Level = "beginner" | "regular";
export type StyleName = "cautious" | "solid" | "loose" | "aggressive";

/** What a bot prefers when several moves are reasonable. How well it thinks is its level. */
export interface Style {
  /** How many starting hands it plays. 1 is normal and higher is more. */
  range: number;
  /** How often it bets or raises with a good hand instead of checking or calling, 0 to 1. */
  aggression: number;
  /** How often it bluffs when it has the chance, 0 to 1. */
  bluff: number;
  /** How much better than the price a call must look. 1 is normal and higher folds more. */
  caution: number;
}

export const STYLES: Record<StyleName, Style> = {
  cautious: { range: 0.75, aggression: 0.55, bluff: 0.08, caution: 1.4 },
  solid: { range: 1, aggression: 0.85, bluff: 0.3, caution: 1 },
  loose: { range: 1.6, aggression: 0.4, bluff: 0.12, caution: 0.6 },
  aggressive: { range: 1.3, aggression: 0.95, bluff: 0.5, caution: 0.8 },
};

export const LEVEL_NAMES: Record<Level, string> = { beginner: "Beginner", regular: "Regular" };

export interface Character {
  name: string;
  style: StyleName;
}

/** The bots you can play against, in seat order. */
export const CHARACTERS: Character[] = [
  { name: "Maya", style: "cautious" },
  { name: "Leo", style: "aggressive" },
  { name: "Rosa", style: "solid" },
  { name: "Sam", style: "loose" },
];

export interface BotProfile {
  level: Level;
  style: StyleName;
}

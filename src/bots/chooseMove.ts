import type { Move, PlayerView } from "../game/types.ts";
import { chooseBeginnerMove } from "./beginner.ts";
import { type BotProfile, STYLES } from "./profiles.ts";
import { chooseRegularMove } from "./regular.ts";

const LEVELS = { beginner: chooseBeginnerMove, regular: chooseRegularMove };

/** The whole bot: what it can see goes in, and its move comes out. */
export function chooseMove(
  view: PlayerView,
  { level, style }: BotProfile,
  random: () => number = Math.random,
): Move {
  return LEVELS[level](view, STYLES[style], random);
}

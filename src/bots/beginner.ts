import type { Move, PlayerView } from "../game/types.ts";
import { startingHandRank, winChance } from "./handStrength.ts";
import { checkOrCall, checkOrFold, inBigBlinds, myPlayer, pick, raiseTo } from "./moves.ts";
import type { Style } from "./profiles.ts";

/**
 * Makes common beginner mistakes on purpose:
 * - looks only at its own cards, and forgets how many players it has to beat
 * - ignores where it sits and whether a call is good value
 * - plays too many hands and calls too often
 */
export function chooseBeginnerMove(view: PlayerView, style: Style, random: () => number): Move {
  return view.street === "preflop"
    ? beforeFlop(view, style, random)
    : afterFlop(view, style, random);
}

/** A beginner judges hands roughly, so the same cards can feel better or worse. */
const misjudge = (value: number, random: () => number) => value + (random() - 0.5) * 0.16;

function beforeFlop(view: PlayerView, style: Style, random: () => number): Move {
  const rank = misjudge(startingHandRank(view.myCards), random);
  const { callAmount } = view.legalMoves!;
  const shareOfStack = callAmount / myPlayer(view).stack;

  if (rank < 0.07 && random() < style.aggression && inBigBlinds(callAmount) < 10) {
    return raiseTo(view, callAmount + myPlayer(view).bet + pick([20, 30, 40, 60], random));
  }
  const playable = shareOfStack > 0.5 ? 0.1 : shareOfStack > 0.15 ? 0.25 : 0.6;
  return rank < playable * Math.min(style.range, 1.4) ? checkOrCall(view) : checkOrFold(view);
}

function afterFlop(view: PlayerView, style: Style, random: () => number): Move {
  // The mistake: this is the chance against one player, however many there are.
  const feeling = misjudge(winChance(view.myCards, view.board, 1, random, 200), random);
  const { callAmount } = view.legalMoves!;
  const betSize = view.pot * pick([0.3, 0.5, 1], random);

  if (callAmount === 0) {
    const likesHand = feeling > 0.72 && random() < style.aggression;
    const bluffs = random() < style.bluff * 0.2;
    return likesHand || bluffs ? raiseTo(view, betSize) : checkOrCall(view);
  }
  if (feeling > 0.9 && random() < style.aggression) {
    return raiseTo(view, myPlayer(view).bet + callAmount * 2 + betSize);
  }
  const bigBet = callAmount > myPlayer(view).stack * 0.3;
  const needed = (bigBet ? 0.62 : 0.4) + (style.caution - 1) * 0.1;
  return feeling > needed ? checkOrCall(view) : checkOrFold(view);
}

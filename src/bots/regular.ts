import { BIG_BLIND } from "../game/pokerGame.ts";
import { potBet } from "../game/potBet.ts";
import type { Move, PlayerView } from "../game/types.ts";
import { startingHandRank, winChance } from "./handStrength.ts";
import {
  checkOrCall, checkOrFold, inBigBlinds, myPlayer, opponentsLeft, pick, raisesThisRound, raiseTo,
} from "./moves.ts";
import type { Style } from "./profiles.ts";

/**
 * Plays sound basic poker: a starting-hand chart, more hands from later seats, calls only when
 * the price is right, and sensible bet sizes. It does not yet work out what opponents hold.
 */
export function chooseRegularMove(view: PlayerView, style: Style, random: () => number): Move {
  return view.street === "preflop"
    ? beforeFlop(view, style, random)
    : afterFlop(view, style, random);
}

/**
 * The share of hands worth opening from each seat, counted in seats before the dealer button.
 * From CardPlayer's chart for six players:
 * https://www.cardplayer.com/online-poker/starting-hands-in-texas-holdem
 */
const OPENING_HANDS = { button: 0.48, oneBefore: 0.28, twoBefore: 0.21, smallBlind: 0.38 };

function openingHands(view: PlayerView): number {
  const seats = view.players.length;
  const { seat } = myPlayer(view);
  if (seat === view.smallBlindSeat) return OPENING_HANDS.smallBlind;
  const beforeButton = (view.buttonSeat - seat + seats) % seats;
  if (beforeButton === 0) return OPENING_HANDS.button;
  return beforeButton === 1 ? OPENING_HANDS.oneBefore : OPENING_HANDS.twoBefore;
}

function beforeFlop(view: PlayerView, style: Style, random: () => number): Move {
  const rank = startingHandRank(view.myCards);
  const me = myPlayer(view);
  const { callAmount } = view.legalMoves!;
  const raises = raisesThisRound(view);
  const callers = view.history.filter(({ type }) => type === "call").length;

  if (raises === 0) {
    const openSize = BIG_BLIND * (pick([2.5, 3], random) + callers);
    if (me.seat === view.bigBlindSeat) {
      const raise = rank < 0.12 * style.range && random() < style.aggression;
      return raise ? raiseTo(view, openSize + BIG_BLIND) : checkOrCall(view);
    }
    if (rank < openingHands(view) * style.range) {
      return random() < style.aggression ? raiseTo(view, openSize) : checkOrCall(view);
    }
    return checkOrFold(view);
  }

  const price = me.bet + callAmount;
  const raiseWith = (raises === 1 ? 0.05 : 0.02) * style.range;
  if (rank < raiseWith && random() < style.aggression) return raiseTo(view, price * 3);

  // The more it costs, the better the hand has to be.
  const cost = inBigBlinds(callAmount);
  const costFactor = Math.min(1, 6 / cost);
  const defending = me.seat === view.bigBlindSeat ? 1.6 : 1;
  const callWith = Math.max(0.035, (raises === 1 ? 0.18 : 0.07) * defending * costFactor);
  return rank < callWith * style.range ? checkOrCall(view) : checkOrFold(view);
}

function afterFlop(view: PlayerView, style: Style, random: () => number): Move {
  const opponents = opponentsLeft(view);
  const chance = winChance(view.myCards, view.board, opponents, random);
  // Winning against three players is harder than against one. This puts both on one scale:
  // the chance of beating each single opponent.
  const strength = chance ** (1 / opponents);
  const { callAmount } = view.legalMoves!;
  // The size never depends on the hand, so it gives nothing away.
  const share = pick([0.5, 0.65, 0.8], random);
  const bet = () => raiseTo(view, potBet(view, share) ?? 0);

  if (callAmount === 0) {
    if (strength > 0.68 && random() < style.aggression) return bet();
    // Bluffs work best against few players, and when the hand can still improve.
    const fewPlayers = [0, 1, 0.4, 0.1][opponents] ?? 0;
    const canImprove = view.street !== "river" && strength > 0.4 ? 1.4 : 1;
    const bluffs = strength < 0.6 && random() < style.bluff * 0.7 * fewPlayers * canImprove;
    return bluffs ? bet() : checkOrCall(view);
  }

  const raises = raisesThisRound(view);
  const raiseLine = 0.86 + 0.04 * (raises - 1);
  if (strength > raiseLine && random() < style.aggression) return bet();

  // Calling must win at least this often to break even.
  const breakEven = callAmount / (view.pot + callAmount);
  // Players who bet big or raise rarely have random cards, so ask for a bit more.
  const betSize = callAmount / Math.max(view.pot - callAmount, BIG_BLIND);
  const safety = (0.04 + 0.08 * Math.min(betSize, 1.5) + 0.06 * (raises - 1)) * style.caution;
  if (chance > breakEven + safety) return checkOrCall(view);

  const bluffRaise = opponents === 1 && raises === 1 && random() < style.bluff * 0.08;
  return bluffRaise ? bet() : checkOrFold(view);
}

import { getBrowserRNG, PokerEngine } from "@pokertools/engine/browser";
import { ActionType, type GameState, type Player } from "@pokertools/types";
import type {
  Card,
  HandResult,
  LegalMoves,
  Move,
  PastMove,
  PlayerAtTable,
  PlayerStatus,
  PlayerView,
  PotResult,
  Street,
  Winner,
} from "./types.ts";

export const SMALLEST_CHIP = 5;
export const SMALL_BLIND = 5;
export const BIG_BLIND = 10;
export const BUY_IN = 1000;

// The library counts in whole $5 chips. That keeps every bet a multiple of $5 and
// makes the odd chip in a split pot worth $5 instead of $1.
const toChips = (dollars: number) => dollars / SMALLEST_CHIP;
const toDollars = (chips: number) => chips * SMALLEST_CHIP;

export interface PlayerSetup {
  id: string;
  name: string;
  /** Bots buy in again by themselves. A human has to choose to. */
  isHuman: boolean;
  startingStack?: number;
}

export interface GameSetup {
  /** In seat order, clockwise. */
  players: PlayerSetup[];
  /** Returns numbers from 0 up to 1. Tests replace it to get repeatable shuffles. */
  random?: () => number;
}

export class IllegalMoveError extends Error {
  override name = "IllegalMoveError";
}

export class PokerGame {
  readonly #engine: PokerEngine;
  readonly #setup: PlayerSetup[];
  readonly #boughtIn = new Map<string, number>();
  #startingStacks = new Map<string, number>();
  #lastResult: HandResult | null = null;

  constructor({ players, random = getBrowserRNG() }: GameSetup) {
    if (players.length < 4 || players.length > 5) {
      throw new Error("The table needs 4 or 5 players.");
    }
    this.#setup = players;
    this.#engine = new PokerEngine({
      smallBlind: toChips(SMALL_BLIND),
      bigBlind: toChips(BIG_BLIND),
      maxPlayers: players.length,
      randomProvider: random,
    });
    players.forEach((player, seat) => {
      const stack = player.startingStack ?? BUY_IN;
      this.#engine.sit(seat, player.id, player.name, toChips(stack));
      this.#boughtIn.set(player.id, stack);
    });
  }

  get handInProgress(): boolean {
    const { handNumber, winners } = this.#engine.state;
    return handNumber > 0 && winners === null;
  }

  /** The player whose turn it is, or null between hands. */
  get turn(): string | null {
    const { actionTo, players } = this.#engine.state;
    return actionTo === null ? null : (players[actionTo]?.id ?? null);
  }

  /** The last finished hand with everyone's cards, for the "show hands" button. */
  get lastResult(): HandResult | null {
    return this.#lastResult;
  }

  stackOf(playerId: string): number {
    return toDollars(this.#player(playerId).stack);
  }

  /** Everything this player has paid in, for working out money won or lost. */
  totalBoughtIn(playerId: string): number {
    return this.#boughtIn.get(this.#player(playerId).id) ?? 0;
  }

  startHand(): void {
    if (this.handInProgress) throw new IllegalMoveError("This hand is not finished yet.");

    for (const { id, name, isHuman } of this.#setup) {
      if (this.stackOf(id) > 0) continue;
      if (isHuman) throw new IllegalMoveError(`${name} needs to buy in before the next hand.`);
      this.buyIn(id);
    }

    // The library keeps every earlier state for its undo feature, which we do not use.
    this.#engine.reconcile({ ...this.#engine.state, previousStates: [] });

    this.#startingStacks = new Map(this.#setup.map(({ id }) => [id, this.stackOf(id)]));
    this.#lastResult = null;
    this.#engine.deal();
    this.#recordResultIfOver();
  }

  /** Buying in is only allowed between hands, and only with no chips left. */
  buyIn(playerId: string): void {
    const { seat, name } = this.#player(playerId);
    if (this.handInProgress) throw new IllegalMoveError("You can only buy in between hands.");
    if (this.stackOf(playerId) > 0) {
      throw new IllegalMoveError("You can only buy in when you have run out of chips.");
    }
    this.#engine.stand(playerId);
    this.#engine.sit(seat, playerId, name, toChips(BUY_IN));
    this.#boughtIn.set(playerId, this.totalBoughtIn(playerId) + BUY_IN);
  }

  act(playerId: string, move: Move): void {
    if (this.turn !== playerId) throw new IllegalMoveError(`It is not ${playerId}'s turn.`);
    const legal = this.#legalMoves();

    switch (move.type) {
      case "fold":
        if (!legal.canFold) throw new IllegalMoveError("There is no bet, so checking is free.");
        this.#engine.act({ type: ActionType.FOLD, playerId });
        break;
      case "check":
        if (!legal.canCheck) throw new IllegalMoveError("There is a bet to call.");
        this.#engine.act({ type: ActionType.CHECK, playerId });
        break;
      case "call":
        if (legal.callAmount === 0) throw new IllegalMoveError("There is nothing to call.");
        this.#engine.act({ type: ActionType.CALL, playerId });
        break;
      case "raise": {
        if (!legal.raise) throw new IllegalMoveError("Raising is not allowed here.");
        const { min, max } = legal.raise;
        if (!Number.isInteger(toChips(move.to))) {
          throw new IllegalMoveError(`Bets go up in steps of $${SMALLEST_CHIP}.`);
        }
        if (move.to < min || move.to > max) {
          throw new IllegalMoveError(`The bet must be from $${min} to $${max}.`);
        }
        // The library turns BET into RAISE when there is already a bet.
        this.#engine.act({ type: ActionType.BET, playerId, amount: toChips(move.to) });
        break;
      }
    }
    this.#recordResultIfOver();
  }

  /** What one player can see. Built field by field so nothing hidden slips through. */
  viewFor(playerId: string): PlayerView {
    const state = this.#engine.state;
    const me = this.#player(playerId);
    const bets = [...state.currentBets.values()].reduce((sum, bet) => sum + bet, 0);
    const pots = state.pots.reduce((sum, pot) => sum + pot.amount, 0);
    const buttonSeat = state.buttonSeat ?? 0;

    return {
      playerId,
      myCards: cardsOf(me),
      handNumber: state.handNumber,
      street: streetName(state.street),
      board: [...state.board],
      pot: toDollars(pots + bets),
      buttonSeat,
      smallBlindSeat: (buttonSeat + 1) % this.#setup.length,
      bigBlindSeat: (buttonSeat + 2) % this.#setup.length,
      players: seated(state).map((player) => playerAtTable(player, state)),
      history: pastMoves(state),
      turn: this.turn,
      legalMoves: this.turn === playerId ? this.#legalMoves() : null,
      winners: state.winners && findWinners(state),
      pots: state.winners && findPots(state),
    };
  }

  #player(playerId: string): Player {
    const player = seated(this.#engine.state).find(({ id }) => id === playerId);
    if (!player) throw new Error(`No player called ${playerId}.`);
    return player;
  }

  #legalMoves(): LegalMoves {
    const state = this.#engine.state;
    const me = this.#player(this.turn!);
    const myBet = state.currentBets.get(me.seat) ?? 0;
    // Before the flop the price is the full big blind, even if that player posted less.
    const minimumPrice = state.street === "PREFLOP" ? state.bigBlind : 0;
    const price = Math.max(minimumPrice, ...state.currentBets.values());
    const toCall = Math.min(price - myBet, me.stack);

    const allIn = myBet + me.stack;
    const someoneCanRespond = seated(state).some(
      ({ id, status, stack }) => id !== me.id && status === "ACTIVE" && stack > 0,
    );
    const canRaise =
      allIn > price &&
      someoneCanRespond &&
      this.#engine.validate({ type: ActionType.BET, playerId: me.id, amount: allIn }).valid;

    return {
      canFold: toCall > 0,
      canCheck: toCall === 0,
      callAmount: toDollars(toCall),
      raise: canRaise
        ? { min: toDollars(Math.min(state.minRaise, allIn)), max: toDollars(allIn) }
        : null,
    };
  }

  #recordResultIfOver(): void {
    const state = this.#engine.state;
    if (state.winners === null) return;
    this.#lastResult = {
      handNumber: state.handNumber,
      board: [...state.board],
      buttonSeat: state.buttonSeat ?? 0,
      players: seated(state).map((player) => ({
        id: player.id,
        name: player.name,
        seat: player.seat,
        cards: cardsOf(player),
        startingStack: this.#startingStacks.get(player.id) ?? 0,
        endingStack: toDollars(player.stack),
        folded: player.status === "FOLDED",
      })),
      history: pastMoves(state),
      winners: findWinners(state),
      pots: findPots(state),
    };
  }
}

function seated(state: GameState): Player[] {
  return state.players.filter((player) => player !== null);
}

function streetName(street: string): Street {
  return street.toLowerCase() as Street;
}

function cardsOf(player: Player): Card[] {
  return (player.hand ?? []).filter((card) => card !== null);
}

function playerAtTable(player: Player, state: GameState): PlayerAtTable {
  const stillIn = player.status === "ACTIVE" || player.status === "ALL_IN";
  const showed = state.street === "SHOWDOWN" && stillIn && player.shownCards !== null;
  return {
    id: player.id,
    name: player.name,
    seat: player.seat,
    stack: toDollars(player.stack),
    bet: toDollars(state.currentBets.get(player.seat) ?? 0),
    status: statusName(player.status),
    shownCards: showed ? cardsOf(player) : null,
  };
}

function statusName(status: string): PlayerStatus {
  if (status === "ACTIVE") return "playing";
  if (status === "ALL_IN") return "all-in";
  if (status === "FOLDED") return "folded";
  return "waiting";
}

const MOVE_NAMES: Partial<Record<ActionType, PastMove["type"]>> = {
  [ActionType.FOLD]: "fold",
  [ActionType.CHECK]: "check",
  [ActionType.CALL]: "call",
  [ActionType.BET]: "bet",
  [ActionType.RAISE]: "raise",
};

function pastMoves(state: GameState): PastMove[] {
  return state.actionHistory.flatMap(({ action, street, resultingStack }) => {
    const type = MOVE_NAMES[action.type];
    if (!type || !("playerId" in action)) return [];
    const chips = "amount" in action ? (action.amount ?? 0) : 0;
    return {
      playerId: action.playerId,
      street: streetName(street ?? "PREFLOP"),
      type,
      amount: toDollars(chips),
      allIn: type !== "fold" && resultingStack === 0,
    };
  });
}

/** The library lists winners per pot. This adds up each player's share. */
function findWinners(state: GameState): Winner[] {
  const winners = new Map<string, Winner>();
  for (const { seat, amount, hand, handRank } of state.winners ?? []) {
    const player = state.players[seat];
    if (!player) continue;
    const bestCards = hand && hand.length === 5 ? [...hand] : null;
    const earlier = winners.get(player.id);
    winners.set(player.id, {
      playerId: player.id,
      amount: (earlier?.amount ?? 0) + toDollars(amount),
      handName: bestCards ? handName(handRank, bestCards) : (earlier?.handName ?? null),
      bestCards: bestCards ?? earlier?.bestCards ?? null,
    });
  }
  return [...winners.values()];
}

/**
 * The library pays pot by pot, but does not say which payment came from which pot. This works
 * out the size of each pot, then matches the payments to them.
 */
function findPots(state: GameState): PotResult[] {
  const payments = [...(state.winners ?? [])];
  const [main, ...sides] = potSizes(state).map((size): PotResult => ({ amount: toDollars(size), winners: [] }));
  // The library pays the side pots first and the main pot last.
  for (const pot of [...sides, main!]) {
    let left = pot.amount;
    while (left > 0 && payments.length > 0) {
      const { seat, amount, hand, handRank } = payments.shift()!;
      pot.winners.push({
        playerId: state.players[seat]!.id,
        amount: toDollars(amount),
        handName: hand && hand.length === 5 ? handName(handRank, [...hand]) : null,
      });
      left -= toDollars(amount);
    }
  }
  return [main!, ...sides];
}

/** In chips. A new pot starts wherever a player still in the hand could not put in any more. */
function potSizes(state: GameState): number[] {
  const players = seated(state);
  const live = players.filter(({ status }) => status === "ACTIVE" || status === "ALL_IN");
  const limits = [...new Set(live.map((player) => player.totalInvestedThisHand))].sort((a, b) => a - b);
  return limits.map((limit, i) => {
    const from = limits[i - 1] ?? 0;
    const to = i === limits.length - 1 ? Infinity : limit;
    return players.reduce(
      (sum, { totalInvestedThisHand: paid }) => sum + Math.min(paid, to) - Math.min(paid, from), 0,
    );
  });
}

function handName(name: string | null, cards: Card[]): string | null {
  const ranks = cards.map((card) => card[0]);
  const isRoyal = name === "Straight Flush" && ranks.includes("A") && ranks.includes("K");
  return isRoyal ? "Royal Flush" : name;
}

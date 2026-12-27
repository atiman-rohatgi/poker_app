/** A card such as "As" (ace of spades) or "Td" (ten of diamonds). */
export type Card = string;

export type Street = "preflop" | "flop" | "turn" | "river" | "showdown";

/** What a player can do on their turn. All amounts in the game are in dollars. */
export type Move =
  | { type: "fold" }
  | { type: "check" }
  | { type: "call" }
  /** Bet or raise. `to` is the player's total bet for this round, not the extra added. */
  | { type: "raise"; to: number };

export interface LegalMoves {
  /** Only offered when there is something to call; otherwise checking is free. */
  canFold: boolean;
  canCheck: boolean;
  /** What calling costs, or 0 when there is nothing to call. */
  callAmount: number;
  /** The allowed range for `raise.to`. `max` is all-in and may be below a normal minimum raise. */
  raise: { min: number; max: number } | null;
}

export type PlayerStatus = "waiting" | "playing" | "folded" | "all-in";

export interface PlayerAtTable {
  id: string;
  name: string;
  seat: number;
  stack: number;
  /** Chips in front of the player in the current betting round. */
  bet: number;
  status: PlayerStatus;
  /** Cards turned face up at a showdown, otherwise null. */
  shownCards: Card[] | null;
}

export interface PastMove {
  playerId: string;
  street: Street;
  type: "fold" | "check" | "call" | "bet" | "raise";
  /** Call: chips added. Bet or raise: the player's total bet for the round. */
  amount: number;
  allIn: boolean;
}

export interface Winner {
  playerId: string;
  amount: number;
  /** For example "Full House", or null when everyone else folded. */
  handName: string | null;
  /** The five cards that won, or null when everyone else folded. */
  bestCards: Card[] | null;
}

/** One pot and who won it. There are several when a player runs out of chips early. */
export interface PotResult {
  amount: number;
  /** More than one player when they tied. `handName` is null when everyone else in it folded. */
  winners: { playerId: string; amount: number; handName: string | null }[];
}

/**
 * Everything one player is allowed to know. Bots receive this and nothing else,
 * so any field added here must be public or belong to the viewing player.
 */
export interface PlayerView {
  playerId: string;
  myCards: Card[];
  handNumber: number;
  street: Street;
  board: Card[];
  /** All chips bet so far in this hand, including the current round. */
  pot: number;
  buttonSeat: number;
  smallBlindSeat: number;
  bigBlindSeat: number;
  players: PlayerAtTable[];
  history: PastMove[];
  /** Whose turn it is, or null when the hand is over. */
  turn: string | null;
  /** This player's options, or null when it is not their turn. */
  legalMoves: LegalMoves | null;
  winners: Winner[] | null;
  /** The main pot first, then any side pots, or null until the hand is over. */
  pots: PotResult[] | null;
}

/** The full record of a finished hand, including cards nobody showed. Never give this to a bot. */
export interface HandResult {
  handNumber: number;
  board: Card[];
  buttonSeat: number;
  players: {
    id: string;
    name: string;
    seat: number;
    cards: Card[];
    startingStack: number;
    endingStack: number;
    folded: boolean;
  }[];
  history: PastMove[];
  winners: Winner[];
  pots: PotResult[];
}

import type { PlayerView } from "./types.ts";

/**
 * When everyone is all-in, the engine deals the remaining shared cards and pays the winner
 * in one go. This turns that final view back into an earlier moment, with only some of the
 * shared cards out and the money still in the pot, so the cards can appear one by one.
 */
export function beforeRunoutEnds(final: PlayerView, cardsShown: number): PlayerView {
  const winners = final.winners ?? [];
  const wonBy = (id: string) => winners.find(({ playerId }) => playerId === id)?.amount ?? 0;
  return {
    ...final,
    board: final.board.slice(0, cardsShown),
    pot: winners.reduce((sum, { amount }) => sum + amount, 0),
    players: final.players.map((player) => ({ ...player, stack: player.stack - wonBy(player.id) })),
    winners: null,
    pots: null,
  };
}

/** The flop is three cards at once. The turn and river are one card each. */
export function nextCardCount(cardsShown: number): number {
  return cardsShown < 3 ? 3 : cardsShown + 1;
}

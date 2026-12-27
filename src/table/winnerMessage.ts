import type { PlayerView, PotResult } from "../game/types.ts";
import { money } from "./money.ts";

/** Who won what, one line per pot, such as "Side pot $590: Rosa wins with two pair". */
export function winnerMessage({ pots, players, playerId, buttonSeat }: PlayerView): string[] {
  if (!pots) return [];
  const nameOf = (id: string) => players.find((player) => player.id === id)!.name;
  /** The player comes first, so a tie reads "You and Leo". */
  const namesIn = ({ winners }: PotResult) =>
    winners
      .toSorted((a, b) => Number(b.playerId === playerId) - Number(a.playerId === playerId))
      .map((winner) => nameOf(winner.playerId));

  const [main, ...sides] = pots;
  const sameWinners = sides.every((pot) => namesIn(pot).join() === namesIn(main!).join());
  // Separate pots only matter when different players won them.
  if (sameWinners) {
    const total = pots.reduce((sum, { amount }) => sum + amount, 0);
    const names = namesIn(main!);
    const how = withHand(main!);
    if (names.length === 1) {
      return [`${names[0]} ${main!.winners[0]!.playerId === playerId ? "win" : "wins"} ${money(total)}${how || ", everyone else folded"}`];
    }
    const lines = [`Split pot ${money(total)}: ${list(names)} tie${how}`];
    const shares = main!.winners.map(({ amount }) => amount);
    if (sides.length === 0 && new Set(shares).size > 1) {
      const lucky = main!.winners.filter(({ amount }) => amount === Math.max(...shares));
      // Odd chips go round the table from the left of the button, one each.
      const fromButton = (id: string) => {
        const { seat } = players.find((player) => player.id === id)!;
        return (seat - buttonSeat - 1 + players.length) % players.length;
      };
      const who = lucky
        .toSorted((a, b) => fromButton(a.playerId) - fromButton(b.playerId))
        .map((winner) => nameOf(winner.playerId));
      lines.push(`Extra $5 chip${who.length > 1 ? "s" : ""} to ${list(who)}, first after the D button`);
    }
    return lines;
  }

  return pots.map((pot, i) => {
    const label = i === 0 ? "Main pot" : sides.length === 1 ? "Side pot" : `Side pot ${i}`;
    const names = namesIn(pot);
    const verb = names.length > 1 ? "tie" : pot.winners[0]!.playerId === playerId ? "win" : "wins";
    const how = withHand(pot) || ", everyone else in it folded";
    return `${label} ${money(pot.amount)}: ${list(names)} ${verb}${how}`;
  });
}

function withHand({ winners }: PotResult): string {
  const handName = winners[0]!.handName;
  return handName ? ` with ${HAND_PHRASES[handName] ?? handName.toLowerCase()}` : "";
}

/** "Leo", "Leo and Sam", or "Leo, Rosa and Sam". */
function list(names: string[]): string {
  return names.length < 2 ? names.join() : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

const HAND_PHRASES: Record<string, string> = {
  "One Pair": "a pair",
  Straight: "a straight",
  Flush: "a flush",
  "Full House": "a full house",
  "Straight Flush": "a straight flush",
  "Royal Flush": "a royal flush",
};

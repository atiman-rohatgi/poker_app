import type { PlayerView } from "../game/types.ts";
import { handChances, percent, rateStartingHand } from "./odds.ts";
import "./MyHands.css";

/** The player's own chance of finishing with each hand, in the same order as the rankings. */
export function MyHands({ view }: { view: PlayerView }) {
  const { myCards, board } = view;
  const chances = handChances(myCards, board);
  const folded = view.players.find(({ id }) => id === view.playerId)!.status === "folded";

  if (!chances) {
    return (
      <div className="my-hands">
        <p className="starting-hand">{rateStartingHand(myCards)}</p>
        <p>
          This compares your two cards with every other pair of cards you could be dealt. Your
          chance of each hand appears after the flop.
        </p>
      </div>
    );
  }

  return (
    <div className="my-hands">
      <ol>
        {chances.map(({ name, chance, current }) => (
          <li key={name} className={chance === 0 && !current ? "impossible" : undefined}>
            <div className="chance-name">
              <strong>{name}</strong>
              {current && <span>You have this now</span>}
            </div>
            <span className="chance-bar" aria-hidden="true">
              <span style={{ width: `${chance * 100}%` }} />
            </span>
            <span className="chance-number">{chance === 0 ? "Not possible" : percent(chance)}</span>
          </li>
        ))}
      </ol>
      <p>
        {folded && "You folded, so this is what you could have had. "}
        {board.length === 5
          ? "All five shared cards are out, so this is your final hand."
          : "Your chance of finishing with each hand once all five shared cards are out."}
      </p>
    </div>
  );
}

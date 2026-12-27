import { HAND_RANKINGS } from "./handRankings.ts";
import { PlayingCard } from "./PlayingCard.tsx";
import "./HandRankings.css";

/** A plain list of the poker hands. It does not look at the player's own cards. */
export function HandRankings({ onClose }: { onClose: () => void }) {
  return (
    <aside className="rankings" aria-labelledby="rankings-title">
      <div className="rankings-content">
        <header>
          <h2 id="rankings-title">Hand rankings</h2>
          <button type="button" onClick={onClose}>
            Close
          </button>
        </header>
        <ol>
          {HAND_RANKINGS.map(({ name, meaning, example, used }) => (
            <li key={name}>
              <div>
                <strong>{name}</strong>
                <span>{meaning}</span>
              </div>
              <div className="rankings-cards">
                {example.map((card, i) => (
                  <PlayingCard card={card} dimmed={i >= used} key={card} />
                ))}
              </div>
            </li>
          ))}
        </ol>
        <p>Best hand first. If two players have the same kind of hand, the higher cards win.</p>
      </div>
    </aside>
  );
}

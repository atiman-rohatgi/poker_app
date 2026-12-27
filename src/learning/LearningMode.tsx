import { opponentsLeft } from "../bots/moves.ts";
import { callPrice } from "../game/callPrice.ts";
import type { PlayerView } from "../game/types.ts";
import { money } from "../table/Table.tsx";
import { type CallVerdict, judgeCall, percent, steadyWinChance } from "./odds.ts";
import "./LearningMode.css";

const VERDICTS: Record<CallVerdict, { className: string; meaning: string }> = {
  "Worth it": {
    className: "verdict-good",
    meaning: "You should win often enough for this call to make money on average.",
  },
  Close: {
    className: "verdict-close",
    meaning: "This is within 5 points of break-even, and your chance is only an estimate.",
  },
  "Not worth it": {
    className: "verdict-bad",
    meaning: "You would not win often enough, so this call loses money on average.",
  },
};

/** The player's chance of winning, and whether a call is worth its price. */
export function LearningMode({ view }: { view: PlayerView }) {
  const me = view.players.find(({ id }) => id === view.playerId)!;
  if (view.winners) return <p className="learning-idle">This hand is over.</p>;
  if (me.status === "folded") return <p className="learning-idle">You folded this hand.</p>;
  if (view.turn === null) {
    return <p className="learning-idle">Everyone is all-in, so there is nothing left to decide.</p>;
  }

  const opponents = opponentsLeft(view);
  const chance = steadyWinChance(view.myCards, view.board, opponents);
  const price = callPrice(view);
  const verdict = price && judgeCall(chance, price);

  return (
    <div className="learning">
      <h3>Your chance of winning</h3>
      <p className="learning-number">{percent(chance)}</p>
      <div className="learning-bar" aria-hidden="true">
        <span style={{ width: `${chance * 100}%` }} />
        {price && <i style={{ left: `${price.chanceNeeded * 100}%` }} />}
      </div>
      <p>
        Against {opponents} {opponents === 1 ? "opponent" : "opponents"} who could hold any cards.
        Someone who bets big often has a strong hand, so your real chance is usually lower then.
      </p>

      <h3>Is a call worth it?</h3>
      {price && verdict ? (
        <>
          <p className={`verdict ${VERDICTS[verdict].className}`}>{verdict}</p>
          <p>{VERDICTS[verdict].meaning}</p>
          <dl>
            <div>
              <dt>Your chance</dt>
              <dd>{percent(chance)}</dd>
            </div>
            <div>
              <dt>Chance you need</dt>
              <dd>{percent(price.chanceNeeded)}</dd>
            </div>
          </dl>
          <p>
            Calling costs {money(price.cost)} to win {money(price.toWin)}. The white line on the
            bar marks the chance you need.
          </p>
          {price.toWin < view.pot && (
            <p>
              The pot is {money(view.pot)}, but you can only win as much from each player as you
              put in yourself.
            </p>
          )}
        </>
      ) : view.turn === view.playerId ? (
        <p>Nobody has bet, so you can check for free.</p>
      ) : (
        <p>You will see this on your turn, if someone has bet.</p>
      )}
    </div>
  );
}

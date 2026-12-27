import { useState } from "react";
import { BIG_BLIND, BUY_IN, SMALL_BLIND } from "../game/pokerGame.ts";
import { Avatar } from "../table/Avatar.tsx";
import { money } from "../table/Table.tsx";
import "./StartScreen.css";

const BOT_NAMES = ["Maya", "Leo", "Rosa", "Sam"];

export function StartScreen({ onStart }: { onStart: (bots: string[]) => void }) {
  const [botCount, setBotCount] = useState(4);
  const bots = BOT_NAMES.slice(0, botCount);

  return (
    <main className="start">
      <h1>Texas Hold'em</h1>
      <p>
        Everyone starts with {money(BUY_IN)}. The blinds are {money(SMALL_BLIND)} and {money(BIG_BLIND)}.
      </p>

      <fieldset>
        <legend>How many bots do you want to play?</legend>
        {[3, 4].map((count) => (
          <label key={count}>
            <input
              type="radio"
              name="bots"
              checked={botCount === count}
              onChange={() => setBotCount(count)}
            />
            {count} bots
          </label>
        ))}
      </fieldset>

      <ul className="start-bots" aria-label="Your opponents">
        {bots.map((name) => (
          <li key={name}>
            <Avatar name={name} />
            {name}
          </li>
        ))}
      </ul>

      <button type="button" className="start-button" onClick={() => onStart(bots)}>
        Deal me in
      </button>
    </main>
  );
}

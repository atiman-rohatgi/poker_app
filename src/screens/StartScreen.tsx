import { useState } from "react";
import { CHARACTERS, type Level, LEVEL_NAMES } from "../bots/profiles.ts";
import { BIG_BLIND, BUY_IN, SMALL_BLIND } from "../game/pokerGame.ts";
import { Avatar } from "../table/Avatar.tsx";
import { money } from "../table/Table.tsx";
import type { GameSettings } from "./GameScreen.tsx";
import "./StartScreen.css";

const LEVEL_HINTS: Record<Level, string> = {
  beginner: "Beginners play too many hands and call too often.",
  regular: "Regulars pick their hands, weigh the price of a call, and bluff more.",
};

export function StartScreen({ onStart }: { onStart: (settings: GameSettings) => void }) {
  const [botCount, setBotCount] = useState(4);
  const [level, setLevel] = useState<Level>("beginner");
  const bots = CHARACTERS.slice(0, botCount);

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

      <fieldset>
        <legend>How good should they be?</legend>
        {(Object.keys(LEVEL_NAMES) as Level[]).map((option) => (
          <label key={option}>
            <input
              type="radio"
              name="level"
              checked={level === option}
              onChange={() => setLevel(option)}
            />
            {LEVEL_NAMES[option]}
          </label>
        ))}
      </fieldset>
      <p className="level-hint">{LEVEL_HINTS[level]}</p>

      <ul className="start-bots" aria-label="Your opponents">
        {bots.map(({ name }) => (
          <li key={name}>
            <Avatar name={name} />
            {name}
          </li>
        ))}
      </ul>

      <button type="button" className="start-button" onClick={() => onStart({ bots, level })}>
        Deal me in
      </button>
    </main>
  );
}

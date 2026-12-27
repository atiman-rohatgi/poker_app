import { useState } from "react";
import type { Move } from "./game/types.ts";
import { SCENES } from "./preview/scenes.ts";
import { ActionBar } from "./table/ActionBar.tsx";
import { money, Table } from "./table/Table.tsx";

export function App() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [showHands, setShowHands] = useState(true);
  const [pressed, setPressed] = useState<string | null>(null);
  const scene = SCENES[sceneIndex]!;

  const pickScene = (index: number) => {
    setSceneIndex(index);
    setPressed(null);
  };

  return (
    <div className="app">
      <header>
        <h1>Poker App</h1>
        <label>
          Preview
          <select value={sceneIndex} onChange={(event) => pickScene(Number(event.target.value))}>
            {SCENES.map(({ name }, index) => (
              <option value={index} key={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <p role="status">
          {pressed
            ? `You chose to ${pressed}. Nothing happens yet; playing comes in step 4.`
            : "Made-up cards, to try out the look."}
        </p>
        <button type="button" aria-pressed={showHands} onClick={() => setShowHands(!showHands)}>
          Show hands: {showHands ? "on" : "off"}
        </button>
      </header>
      <Table view={scene.view} revealed={showHands ? scene.result : null} />
      <ActionBar
        key={sceneIndex}
        view={scene.view}
        onMove={(move) => setPressed(describe(move))}
      />
    </div>
  );
}

function describe(move: Move): string {
  return move.type === "raise" ? `bet a total of ${money(move.to)}` : move.type;
}

import { useState } from "react";
import { GameScreen } from "./screens/GameScreen.tsx";
import { StartScreen } from "./screens/StartScreen.tsx";

export function App() {
  const [bots, setBots] = useState<string[] | null>(null);
  return bots ? (
    <GameScreen bots={bots} onLeave={() => setBots(null)} />
  ) : (
    <StartScreen onStart={setBots} />
  );
}

import { useState } from "react";
import { GameScreen, type GameSettings } from "./screens/GameScreen.tsx";
import { StartScreen } from "./screens/StartScreen.tsx";

export function App() {
  const [settings, setSettings] = useState<GameSettings | null>(null);
  return settings ? (
    <GameScreen settings={settings} onLeave={() => setSettings(null)} />
  ) : (
    <StartScreen onStart={setSettings} />
  );
}

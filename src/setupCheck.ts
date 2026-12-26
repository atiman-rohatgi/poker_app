import { createBrowserEngine } from "@pokertools/engine/browser";

/** Deals one hand to confirm the poker library works. Step 2 replaces this. */
export function checkPokerLibrary(): boolean {
  const engine = createBrowserEngine({ smallBlind: 5, bigBlind: 10, maxPlayers: 5 });
  engine.sit(0, "you", "You", 1000);
  engine.sit(1, "bot-1", "Bot 1", 1000);
  engine.sit(2, "bot-2", "Bot 2", 1000);
  engine.sit(3, "bot-3", "Bot 3", 1000);
  engine.deal();
  return engine.view("you").players[0]?.hand?.length === 2;
}

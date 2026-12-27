import { useEffect, useState } from "react";
import { chooseMove } from "../bots/chooseMove.ts";
import { type Character, type Level, LEVEL_NAMES } from "../bots/profiles.ts";
import { BUY_IN, PokerGame } from "../game/pokerGame.ts";
import { beforeRunoutEnds, nextCardCount } from "../game/runout.ts";
import type { PlayerView } from "../game/types.ts";
import { type PanelTab, SidePanel } from "../learning/SidePanel.tsx";
import { ActionBar } from "../table/ActionBar.tsx";
import { money } from "../table/money.ts";
import { Table } from "../table/Table.tsx";
import "./GameScreen.css";

const YOU = "you";
const CARD_PAUSE = 1400;
const botPause = () => 1000 + Math.random() * 1000;

interface Shown {
  view: PlayerView;
  /** Shared cards showing while the last ones appear one by one, otherwise null. */
  runout: number | null;
}

const idOf = ({ name }: Character) => name.toLowerCase();

/** Such as "up $340". */
function describeProfit(profit: number): string {
  if (profit === 0) return "even";
  return `${profit > 0 ? "up" : "down"} ${money(Math.abs(profit))}`;
}

function newGame(bots: Character[]): PokerGame {
  const game = new PokerGame({
    players: [
      { id: YOU, name: "You", isHuman: true },
      ...bots.map((bot) => ({ id: idOf(bot), name: bot.name, isHuman: false })),
    ],
  });
  game.startHand();
  return game;
}

export interface GameSettings {
  bots: Character[];
  level: Level;
}

interface GameScreenProps {
  settings: GameSettings;
  onLeave: () => void;
}

export function GameScreen({ settings: { bots, level }, onLeave }: GameScreenProps) {
  const [game] = useState(() => newGame(bots));
  const [{ view, runout }, setShown] = useState<Shown>(() => ({
    view: game.viewFor(YOU),
    runout: null,
  }));
  const [showHands, setShowHands] = useState(true);
  const [showPanel, setShowPanel] = useState(false);
  const [panelTab, setPanelTab] = useState<PanelTab>("rankings");
  const [profitBefore, setProfitBefore] = useState(0);

  /** Runs a change on the game, then shows what happened. */
  const update = (change: () => void) => {
    const cardsBefore = game.viewFor(YOU).board.length;
    change();
    const next = game.viewFor(YOU);
    const allInRunout = next.winners !== null && next.board.length > cardsBefore;
    setShown({ view: next, runout: allInRunout ? cardsBefore : null });
  };

  /** Lets the bot whose turn it is make its move. */
  const playBot = (bot: Character) => {
    game.act(idOf(bot), chooseMove(game.viewFor(idOf(bot)), { level, style: bot.style }));
  };
  const botToAct = () => bots.find((bot) => idOf(bot) === game.turn);

  useEffect(() => {
    const bot = botToAct();
    if (!bot) return;
    const timer = setTimeout(() => update(() => playBot(bot)), botPause());
    return () => clearTimeout(timer);
  }, [view]);

  useEffect(() => {
    if (runout === null) return;
    const timer = setTimeout(() => {
      const allShown = runout >= view.board.length;
      setShown({ view, runout: allShown ? null : nextCardCount(runout) });
    }, CARD_PAUSE);
    return () => clearTimeout(timer);
  }, [view, runout]);

  const shownView = runout === null ? view : beforeRunoutEnds(view, runout);
  const handOver = shownView.winners !== null;
  const outOfChips = handOver && game.stackOf(YOU) === 0;

  const folded = view.players.find(({ id }) => id === YOU)!.status === "folded";
  // Only finished hands count, so the total does not move with every bet or give away a result.
  const profit = handOver ? game.stackOf(YOU) - game.totalBoughtIn(YOU) : profitBefore;

  const skipToEnd = () => {
    for (let bot = botToAct(); bot; bot = botToAct()) playBot(bot);
    setShown({ view: game.viewFor(YOU), runout: null });
  };

  const nextHand = () => {
    setProfitBefore(profit);
    update(() => {
      if (outOfChips) game.buyIn(YOU);
      game.startHand();
    });
  };

  return (
    <div className="game">
      <header>
        <h1>Poker App</h1>
        <p>
          <strong>
            Hand {view.handNumber}, {describeProfit(profit)}
          </strong>
          {LEVEL_NAMES[level]} bots
        </p>
        <button
          type="button"
          aria-expanded={showPanel}
          onClick={() => setShowPanel(!showPanel)}
        >
          Hand guide
        </button>
        <button type="button" aria-pressed={showHands} onClick={() => setShowHands(!showHands)}>
          Show hands: {showHands ? "on" : "off"}
        </button>
        <button type="button" onClick={onLeave}>
          Leave table
        </button>
      </header>
      <div className="game-middle">
        <Table view={shownView} revealed={handOver && showHands ? game.lastResult : null}>
          {handOver && (
            <button type="button" className="next-hand" onClick={nextHand}>
              {outOfChips ? `Buy in for ${money(BUY_IN)}` : "Next hand"}
            </button>
          )}
          {folded && !handOver && (
            <button type="button" className="skip-hand" onClick={skipToEnd}>
              Skip to the end
            </button>
          )}
        </Table>
        {showPanel && (
          <SidePanel
            view={shownView}
            tab={panelTab}
            onTab={setPanelTab}
            onClose={() => setShowPanel(false)}
          />
        )}
      </div>
      <ActionBar
        key={`${view.handNumber}-${view.history.length}`}
        view={shownView}
        onMove={(move) => update(() => game.act(YOU, move))}
      />
    </div>
  );
}

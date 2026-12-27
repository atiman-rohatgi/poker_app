import { useEffect, useState } from "react";
import { chooseMove } from "../bots/chooseMove.ts";
import { type Character, type Level, LEVEL_NAMES } from "../bots/profiles.ts";
import { BUY_IN, PokerGame } from "../game/pokerGame.ts";
import { beforeRunoutEnds, nextCardCount } from "../game/runout.ts";
import type { PlayerView } from "../game/types.ts";
import { ActionBar } from "../table/ActionBar.tsx";
import { money, Table } from "../table/Table.tsx";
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

  /** Runs a change on the game, then shows what happened. */
  const update = (change: () => void) => {
    const cardsBefore = game.viewFor(YOU).board.length;
    change();
    const next = game.viewFor(YOU);
    const allInRunout = next.winners !== null && next.board.length > cardsBefore;
    setShown({ view: next, runout: allInRunout ? cardsBefore : null });
  };

  useEffect(() => {
    const bot = bots.find((character) => idOf(character) === view.turn);
    if (!bot) return;
    const timer = setTimeout(() => {
      const move = chooseMove(game.viewFor(idOf(bot)), { level, style: bot.style });
      update(() => game.act(idOf(bot), move));
    }, botPause());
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

  const nextHand = () =>
    update(() => {
      if (outOfChips) game.buyIn(YOU);
      game.startHand();
    });

  return (
    <div className="game">
      <header>
        <h1>Poker App</h1>
        <p>
          Hand {view.handNumber}, {LEVEL_NAMES[level]} bots
        </p>
        <button type="button" aria-pressed={showHands} onClick={() => setShowHands(!showHands)}>
          Show hands: {showHands ? "on" : "off"}
        </button>
        <button type="button" onClick={onLeave}>
          Leave table
        </button>
      </header>
      <Table view={shownView} revealed={handOver && showHands ? game.lastResult : null}>
        {handOver && (
          <button type="button" className="next-hand" onClick={nextHand}>
            {outOfChips ? `Buy in for ${money(BUY_IN)}` : "Next hand"}
          </button>
        )}
      </Table>
      <ActionBar
        key={`${view.handNumber}-${view.history.length}`}
        view={shownView}
        onMove={(move) => update(() => game.act(YOU, move))}
      />
    </div>
  );
}

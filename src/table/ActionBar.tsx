import { useState } from "react";
import { potBet } from "../game/potBet.ts";
import type { Move, PlayerView } from "../game/types.ts";
import { Chip, CHIPS } from "./Chips.tsx";
import { money } from "./Table.tsx";
import "./ActionBar.css";

const STEP = CHIPS[0].value;

interface ActionBarProps {
  view: PlayerView;
  onMove: (move: Move) => void;
}

/** All four moves are always visible. The ones that are not allowed are greyed out. */
export function ActionBar({ view, onMove }: ActionBarProps) {
  const [chosen, setChosen] = useState(0);
  const legal = view.legalMoves;
  const range = legal?.raise ?? null;
  const verb = view.players.some(({ bet }) => bet > 0) ? "Raise to" : "Bet";
  const canRaise = range !== null && chosen >= range.min;

  const choose = (amount: number) => setChosen(Math.max(0, Math.min(amount, range?.max ?? 0)));
  // The first press of plus jumps to the smallest bet allowed, and minus drops below it to zero.
  const increase = () => range && choose(chosen < range.min ? range.min : chosen + STEP);
  const decrease = () => range && choose(chosen <= range.min ? 0 : chosen - STEP);

  return (
    <div className="action-bar">
      <div className="bet-builder">
        <div className="chip-tray" role="group" aria-label="Add chips to your bet">
          {CHIPS.map((chip) => (
            <button
              type="button"
              className="chip-button"
              key={chip.value}
              aria-label={`Add $${chip.value}`}
              disabled={!range || chosen >= range.max}
              onClick={() => choose(chosen + chip.value)}
            >
              <Chip chip={chip} />
            </button>
          ))}
        </div>
        <div className="bet-amount">
          <button type="button" aria-label="Decrease bet" disabled={chosen === 0} onClick={decrease}>
            −
          </button>
          <output aria-label="Your bet">
            <strong>{money(chosen)}</strong>
            <small>{range ? `Minimum ${money(range.min)}` : "\u00a0"}</small>
          </output>
          <button
            type="button"
            aria-label="Increase bet"
            disabled={!range || chosen >= range.max}
            onClick={increase}
          >
            +
          </button>
        </div>
        <div className="bet-shortcuts">
          <button type="button" disabled={!range} onClick={() => choose(potBet(view, 0.5) ?? 0)}>
            Half pot
          </button>
          <button type="button" disabled={!range} onClick={() => choose(potBet(view, 1) ?? 0)}>
            Pot
          </button>
          <button type="button" disabled={chosen === 0} onClick={() => choose(0)}>
            Clear
          </button>
          <button
            type="button"
            disabled={!range || chosen === range.max}
            onClick={() => range && choose(range.max)}
          >
            All-in
          </button>
        </div>
      </div>

      <div className="moves">
        <button type="button" disabled={!legal?.canFold} onClick={() => onMove({ type: "fold" })}>
          Fold
        </button>
        <button type="button" disabled={!legal?.canCheck} onClick={() => onMove({ type: "check" })}>
          Check
        </button>
        <button type="button" disabled={!legal?.callAmount} onClick={() => onMove({ type: "call" })}>
          Call{legal?.callAmount ? ` ${money(legal.callAmount)}` : ""}
        </button>
        <button
          type="button"
          className="move-raise"
          disabled={!canRaise}
          onClick={() => onMove({ type: "raise", to: chosen })}
        >
          {canRaise ? `${verb} ${money(chosen)}` : verb === "Bet" ? "Bet" : "Raise"}
        </button>
      </div>
    </div>
  );
}

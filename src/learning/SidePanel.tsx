import type { KeyboardEvent } from "react";
import type { PlayerView } from "../game/types.ts";
import { HandRankings } from "../table/HandRankings.tsx";
import { MyHands } from "./MyHands.tsx";
import "./SidePanel.css";

const TABS = { rankings: "Rankings", mine: "My hands", learning: "Learning mode" };
export type PanelTab = keyof typeof TABS;
const TAB_ORDER = Object.keys(TABS) as PanelTab[];

interface SidePanelProps {
  /** What is on screen, so the panel never gets ahead of cards still being turned over. */
  view: PlayerView;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  onClose: () => void;
}

export function SidePanel({ view, tab, onTab, onClose }: SidePanelProps) {
  /** The arrow keys move between tabs, as people using a keyboard expect. */
  const moveWithArrows = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = (TAB_ORDER.indexOf(tab) + step + TAB_ORDER.length) % TAB_ORDER.length;
    onTab(TAB_ORDER[next]!);
    (event.currentTarget.children[next] as HTMLElement).focus();
  };

  return (
    <aside className="panel" aria-label="Hand guide">
      <div className="panel-content">
        <div className="panel-top">
          <div role="tablist" aria-label="Hand guide" onKeyDown={moveWithArrows}>
            {TAB_ORDER.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                id={`tab-${name}`}
                aria-selected={tab === name}
                aria-controls="panel-body"
                tabIndex={tab === name ? 0 : -1}
                onClick={() => onTab(name)}
              >
                {TABS[name]}
              </button>
            ))}
          </div>
          <button type="button" className="panel-close" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div role="tabpanel" id="panel-body" aria-labelledby={`tab-${tab}`}>
          {tab === "rankings" && <HandRankings />}
          {tab === "mine" && <MyHands view={view} />}
          {tab === "learning" && (
            <p>Your chance of winning, and whether a call is worth it. Coming in step 3.</p>
          )}
        </div>
      </div>
    </aside>
  );
}

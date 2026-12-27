import type { Move, PlayerView } from "../game/types.ts";

/** Fills the seats until the real bots arrive in step 5. It only checks or calls. */
export function chooseStandInMove(view: PlayerView): Move {
  return view.legalMoves?.canCheck ? { type: "check" } : { type: "call" };
}

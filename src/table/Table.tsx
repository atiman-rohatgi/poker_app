import type { CSSProperties, ReactNode } from "react";
import type { Card, HandResult, PlayerAtTable, PlayerView } from "../game/types.ts";
import { Avatar } from "./Avatar.tsx";
import { ChipPiles } from "./Chips.tsx";
import { CardBack, PlayingCard } from "./PlayingCard.tsx";
import "./Table.css";

type Point = [x: number, y: number];

/** Where a player's things go, on a table drawn 100 units wide and 56 high. */
interface Spot {
  player: Point;
  cards: Point;
  bet: Point;
  button: Point;
}

const YOU: Spot = { player: [50, 51.8], cards: [50, 42.2], bet: [50, 33.2], button: [39.5, 43] };
const LEFT: Spot = { player: [8, 26], cards: [20, 25], bet: [26.5, 33.5], button: [18, 32.5] };
const TOP_LEFT: Spot = { player: [28, 6], cards: [39.5, 10.6], bet: [33, 18.5], button: [22, 14.5] };
const TOP: Spot = { player: [44, 6], cards: [55.5, 10.6], bet: [70, 12.5], button: [36, 11.5] };
const TOP_RIGHT: Spot = { player: [72, 6], cards: [60.5, 10.6], bet: [67, 18.5], button: [78, 14.5] };
const RIGHT: Spot = { player: [92, 26], cards: [80, 25], bet: [73.5, 33.5], button: [82, 32.5] };

/** Clockwise from you, for 3 and 4 bots. */
const SPOTS: Record<number, Spot[]> = {
  4: [YOU, LEFT, TOP, RIGHT],
  5: [YOU, LEFT, TOP_LEFT, TOP_RIGHT, RIGHT],
};

export const money = (amount: number) => `$${amount.toLocaleString("en-US")}`;

interface TableProps {
  view: PlayerView;
  /** The finished hand, when everyone's cards should be shown. */
  revealed: HandResult | null;
  /** Shown in the space below the shared cards. */
  children?: ReactNode;
}

export function Table({ view, revealed, children }: TableProps) {
  const mySeat = view.players.findIndex(({ id }) => id === view.playerId);
  const spots = SPOTS[view.players.length]!;
  const spotFor = (seat: number) => spots[(seat - mySeat + spots.length) % spots.length]!;
  const winningCards = view.winners?.flatMap(({ bestCards }) => bestCards ?? []) ?? [];
  const betsOnTable = view.players.reduce((sum, { bet }) => sum + bet, 0);
  const isDimmed = (card: Card) => winningCards.length > 0 && !winningCards.includes(card);

  return (
    <div className="stage">
      <div className="table">
        <div className="table-rail">
          <div className="table-felt" />
        </div>

        <At point={[50, 17.8]} className="pot">
          {view.winners ? (
            <WinnerText view={view} />
          ) : (
            <>
              {/* Bets stay in front of the players until the round ends. */}
              <ChipPiles amount={view.pot - betsOnTable} />
              <span>Pot {money(view.pot)}</span>
            </>
          )}
        </At>

        <At point={[50, 25]} className="board">
          {[0, 1, 2, 3, 4].map((i) => {
            const card = view.board[i];
            return (
              <div className="card-slot" key={i}>
                {card && <PlayingCard card={card} dimmed={isDimmed(card)} />}
              </div>
            );
          })}
        </At>

        <At point={[50, 33.2]} className="table-action">
          {children}
        </At>

        <At point={[71.5, 24.5]} className="deck">
          <CardBack label="The deck" />
          <CardBack label="" />
          <CardBack label="" />
        </At>

        {view.players.map((player) => {
          const spot = spotFor(player.seat);
          const isMe = player.id === view.playerId;
          return (
            <div key={player.id}>
              <At point={spot.cards} className={isMe ? "hole-cards my-cards" : "hole-cards"}>
                <HoleCards player={player} view={view} revealed={revealed} isDimmed={isDimmed} />
              </At>
              <At point={spot.player} className="seat-spot">
                <Seat player={player} view={view} />
              </At>
              {player.bet > 0 && (
                <At point={spot.bet} className="bet">
                  <ChipPiles amount={player.bet} />
                  <span>{money(player.bet)}</span>
                </At>
              )}
              {player.seat === view.buttonSeat && (
                <At point={spot.button} className="dealer-button">
                  <span title="Dealer button">D</span>
                </At>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function At({ point: [x, y], className, children }: { point: Point; className: string; children: ReactNode }) {
  return (
    <div className={`at ${className}`} style={{ "--x": x, "--y": y } as CSSProperties}>
      {children}
    </div>
  );
}

function Seat({ player, view }: { player: PlayerAtTable; view: PlayerView }) {
  const won = view.winners?.some(({ playerId }) => playerId === player.id);
  const classes = [
    "seat",
    player.id === view.playerId && "seat-mine",
    view.turn === player.id && "seat-turn",
    player.status === "folded" && "seat-folded",
    won && "seat-won",
  ];
  return (
    <div className={classes.filter(Boolean).join(" ")}>
      <Avatar name={player.name} />
      <div className="seat-plate">
        <strong>{player.name}</strong>
        <span>{money(player.stack)}</span>
      </div>
      <div className="seat-note">{seatNote(player, view)}</div>
    </div>
  );
}

function HoleCards({ player, view, revealed, isDimmed }: {
  player: PlayerAtTable;
  view: PlayerView;
  revealed: HandResult | null;
  isDimmed: (card: Card) => boolean;
}) {
  const isMe = player.id === view.playerId;
  const cards = isMe
    ? view.myCards
    : (player.shownCards ?? revealed?.players.find(({ id }) => id === player.id)?.cards);
  const folded = player.status === "folded";

  if (cards) {
    return cards.map((card) => (
      <PlayingCard card={card} dimmed={folded || isDimmed(card)} key={card} />
    ));
  }
  if (folded || player.status === "waiting") return null;
  return (
    <>
      <CardBack label={`${player.name}'s hidden cards`} />
      <CardBack label="" />
    </>
  );
}

/** The short line under a player's name, such as "Raised to $40". */
function seatNote(player: PlayerAtTable, view: PlayerView): string {
  const winner = view.winners?.find(({ playerId }) => playerId === player.id);
  if (winner) return `Won ${money(winner.amount)}`;
  if (player.status === "folded") return "Folded";
  if (player.status === "all-in") return "All-in";
  if (view.turn === player.id) return player.id === view.playerId ? "Your turn" : "Thinking…";

  // Notes stay up after a round ends, until someone acts in the next one.
  const last = view.history.findLast(({ playerId }) => playerId === player.id);
  if (last && last.street === view.history.at(-1)?.street) {
    if (last.type === "check") return "Checked";
    if (last.type === "call") return "Called";
    if (last.type === "bet") return `Bet ${money(last.amount)}`;
    if (last.type === "raise") return `Raised to ${money(last.amount)}`;
  }
  if (!last && player.seat === view.smallBlindSeat) return "Small blind";
  if (!last && player.seat === view.bigBlindSeat) return "Big blind";
  return "";
}

function WinnerText({ view }: { view: PlayerView }) {
  return view.winners!.map(({ playerId, amount, handName }) => {
    const { name } = view.players.find(({ id }) => id === playerId)!;
    const verb = playerId === view.playerId ? "win" : "wins";
    return (
      <span className="winner-text" key={playerId}>
        {name} {verb} {money(amount)}
        {handName && ` with ${HAND_PHRASES[handName] ?? handName.toLowerCase()}`}
      </span>
    );
  });
}

const HAND_PHRASES: Record<string, string> = {
  "One Pair": "a pair",
  Straight: "a straight",
  Flush: "a flush",
  "Full House": "a full house",
  "Straight Flush": "a straight flush",
  "Royal Flush": "a royal flush",
};

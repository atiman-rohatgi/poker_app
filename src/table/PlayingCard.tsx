import { useId } from "react";
import type { Card } from "../game/types.ts";
import "./PlayingCard.css";

const SUITS = {
  s: { name: "spades", red: false, path: "M50 6C62 30 90 42 90 64c0 14-10 22-21 22-7 0-12-3-15-8 1 8 4 13 10 17H36c6-4 9-9 10-17-3 5-8 8-15 8-11 0-21-8-21-22C10 42 38 30 50 6Z" },
  h: { name: "hearts", red: true, path: "M50 92C24 70 8 54 8 34 8 19 19 9 31 9c9 0 16 5 19 13 3-8 10-13 19-13 12 0 23 10 23 25 0 20-16 36-42 58Z" },
  d: { name: "diamonds", red: true, path: "M50 5C59 22 70 37 84 50 70 63 59 78 50 95 41 78 30 63 16 50 30 37 41 22 50 5Z" },
  c: { name: "clubs", red: false, path: "M50 7c12 0 21 9 21 20 0 6-2 11-6 15 3-1 6-2 9-2 11 0 20 9 20 20s-9 20-20 20c-8 0-15-4-19-11 1 11 4 19 11 25H34c7-6 10-14 11-25-4 7-11 11-19 11C15 80 6 71 6 60s9-20 20-20c3 0 6 1 9 2-4-4-6-9-6-15C29 16 38 7 50 7Z" },
} as const;

const RANK_NAMES: Record<string, string> = {
  A: "Ace", K: "King", Q: "Queen", J: "Jack", T: "10",
};

/** A face-up card. Its size comes from the `--card-width` CSS variable. */
export function PlayingCard({ card, dimmed = false }: { card: Card; dimmed?: boolean }) {
  const rank = card[0]!;
  const suit = SUITS[card[1] as keyof typeof SUITS];
  const classes = ["card", "card-face", suit.red && "card-red", dimmed && "card-dimmed"];
  return (
    <div
      className={classes.filter(Boolean).join(" ")}
      role="img"
      aria-label={`${RANK_NAMES[rank] ?? rank} of ${suit.name}`}
    >
      <span className={rank === "T" ? "card-rank card-rank-ten" : "card-rank"}>
        {rank === "T" ? "10" : rank}
      </span>
      <svg className="card-suit" viewBox="0 0 100 100" aria-hidden="true">
        <path d={suit.path} />
      </svg>
    </div>
  );
}

/** The back of a card, drawn from docs/images/card-back-reference.png. */
export function CardBack({ label = "Face-down card" }: { label?: string }) {
  const id = useId();
  return (
    <div className="card card-back" role="img" aria-label={label}>
      <svg viewBox="0 0 100 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <pattern
            id={id}
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
            patternTransform="translate(50 70) rotate(12) scale(0.9)"
          >
            <rect width="40" height="40" fill="#f3dfc1" />
            <g fill="#bf1f2c">
              {/* Pointed bars along the edges of each square. */}
              <path d="M0 1Q4.2 20 0 39Q-4.2 20 0 1ZM40 1Q44.2 20 40 39Q35.8 20 40 1Z" />
              <path d="M1 0Q20 4.2 39 0Q20-4.2 1 0ZM1 40Q20 44.2 39 40Q20 35.8 1 40Z" />
              {/* The flower: a round centre and four petals. */}
              <circle cx="20" cy="20" r="4.9" />
              <rect x="14.2" y="5.2" width="11.6" height="7.8" rx="3.4" />
              <rect x="14.2" y="27" width="11.6" height="7.8" rx="3.4" />
              <rect x="5.2" y="14.2" width="7.8" height="11.6" rx="3.4" />
              <rect x="27" y="14.2" width="7.8" height="11.6" rx="3.4" />
            </g>
            <g fill="#8f2430">
              <circle cx="9.3" cy="9.3" r="0.9" />
              <circle cx="30.7" cy="9.3" r="0.9" />
              <circle cx="9.3" cy="30.7" r="0.9" />
              <circle cx="30.7" cy="30.7" r="0.9" />
            </g>
          </pattern>
        </defs>
        <rect width="100" height="140" fill={`url(#${id})`} />
      </svg>
    </div>
  );
}

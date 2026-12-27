import "./Chips.css";

/** Every chip value, smallest first, with colours close to a casino's. */
export const CHIPS = [
  { value: 5, name: "red", body: "#c42f36", edge: "#fbf3e4", text: "#fff" },
  { value: 10, name: "blue", body: "#2563b0", edge: "#fbf3e4", text: "#fff" },
  { value: 20, name: "yellow", body: "#efbf2f", edge: "#7a5200", text: "#2b1d00" },
  { value: 50, name: "orange", body: "#e2701f", edge: "#fbf3e4", text: "#fff" },
  { value: 100, name: "black", body: "#24262b", edge: "#fbf3e4", text: "#fff" },
  { value: 500, name: "purple", body: "#7440a6", edge: "#fbf3e4", text: "#fff" },
] as const;

type ChipKind = (typeof CHIPS)[number];

export function Chip({ chip }: { chip: ChipKind }) {
  return (
    <svg className="chip" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="49" fill={chip.body} />
      {/* Six stripes around the rim. */}
      <circle
        cx="50"
        cy="50"
        r="42.5"
        fill="none"
        stroke={chip.edge}
        strokeWidth="13"
        strokeDasharray="17 27.506"
        strokeDashoffset="8.5"
      />
      <circle cx="50" cy="50" r="49" fill="none" stroke="rgb(255 255 255 / 0.22)" strokeWidth="2" />
      <circle cx="50" cy="50" r="34" fill={chip.body} stroke={chip.edge} strokeWidth="2" />
      <text
        x="50"
        y="50"
        fill={chip.text}
        fontSize={chip.value >= 100 ? 27 : 33}
        fontWeight="700"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {chip.value}
      </text>
    </svg>
  );
}

/** An amount shown as small piles of chips, largest value first. */
export function ChipPiles({ amount }: { amount: number }) {
  let left = amount;
  const piles = CHIPS.toReversed().flatMap((chip) => {
    const count = Math.floor(left / chip.value);
    left -= count * chip.value;
    return count > 0 ? [{ chip, count: Math.min(count, 6) }] : [];
  });
  return (
    <span className="chip-piles" aria-hidden="true">
      {piles.map(({ chip, count }) => (
        <span className="chip-pile" key={chip.value}>
          {Array.from({ length: count }, (_, i) => (
            <Chip chip={chip} key={i} />
          ))}
        </span>
      ))}
    </span>
  );
}

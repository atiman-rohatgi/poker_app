import type { ReactNode } from "react";

interface Look {
  background: string;
  skin: string;
  hair: string;
  shirt: string;
  /** Drawn behind the head. */
  hairBack?: ReactNode;
  /** Drawn over the forehead. */
  hairFront: ReactNode;
  extra?: ReactNode;
}

const LOOKS: Record<string, Look> = {
  // Long, dark, side-parted hair.
  Maya: {
    background: "#3f7f86",
    skin: "#b97a50",
    hair: "#2a1a16",
    shirt: "#f0c75e",
    hairBack: <path d="M25 46c0-18 10-29 25-29s25 11 25 29v31H25Z" />,
    hairFront: <path d="M31 45c1-14 9-22 20-22 10 0 17 7 18 21-9-1-19-5-25-12-2 6-7 10-13 13Z" />,
  },
  // Short, swept-up hair and a beard.
  Leo: {
    background: "#8a5a3c",
    skin: "#f0c6a0",
    hair: "#7b4322",
    shirt: "#2f4a6d",
    hairFront: <path d="M30 42c-2-15 8-25 22-24 13 0 20 9 18 24-3-5-5-8-6-11-9 2-20 1-27-2-3 4-5 8-7 13Z" />,
    extra: <path d="M31 50c1 17 9 24 19 24s18-7 19-24c-2 5-4 7-7 8-7-3-17-3-24 0-3-1-5-3-7-8Zm12 11c4-2 10-2 14 0-2 5-12 5-14 0Z" />,
  },
  // Curly red hair and glasses.
  Rosa: {
    background: "#5e6f4a",
    skin: "#f4d0b3",
    hair: "#b2492a",
    shirt: "#a5385a",
    hairBack: (
      <g>
        <circle cx="29" cy="39" r="11" /><circle cx="36" cy="26" r="11" />
        <circle cx="50" cy="21" r="12" /><circle cx="64" cy="26" r="11" />
        <circle cx="71" cy="39" r="11" /><circle cx="27" cy="53" r="9" />
        <circle cx="73" cy="53" r="9" />
      </g>
    ),
    hairFront: (
      <g>
        <circle cx="39" cy="31" r="7" /><circle cx="50" cy="28" r="8" /><circle cx="61" cy="31" r="7" />
      </g>
    ),
    extra: (
      <g fill="none" stroke="#33272a" strokeWidth="2">
        <circle cx="42" cy="48" r="6.5" /><circle cx="58" cy="48" r="6.5" /><path d="M48.5 48h3" />
      </g>
    ),
  },
  // Cropped black hair.
  Sam: {
    background: "#6a5a8c",
    skin: "#7d4e33",
    hair: "#17120f",
    shirt: "#d9e0e6",
    hairFront: <path d="M30 43c-1-16 8-25 20-25s21 9 20 25c-2-6-4-9-7-11-8-3-18-3-26 0-3 2-5 5-7 11Z" />,
  },
  You: {
    background: "#b08a4a",
    skin: "#d9a57c",
    hair: "#3a2a22",
    shirt: "#2d6a4f",
    hairFront: <path d="M30 44c-3-17 8-27 21-26 13 0 21 10 19 26-2-4-4-7-5-10-6 0-11-2-15-5-5 5-13 8-20 15Z" />,
  },
};

export function Avatar({ name }: { name: string }) {
  const look = LOOKS[name] ?? LOOKS.You!;
  return (
    <svg className="avatar" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="50" fill={look.background} />
      <g fill={look.hair}>{look.hairBack}</g>
      <path d="M14 86c4-14 18-19 36-19s32 5 36 19a50 50 0 0 1-72 0Z" fill={look.shirt} />
      <path d="M42 60h16v11c-3 5-13 5-16 0Z" fill={look.skin} />
      <ellipse cx="50" cy="47" rx="19" ry="22" fill={look.skin} />
      <g fill="#241a18">
        <circle cx="42" cy="48" r="2.2" />
        <circle cx="58" cy="48" r="2.2" />
      </g>
      <g fill={look.hair}>
        {look.hairFront}
        {look.extra}
      </g>
      <path d="M44 59q6 4.5 12 0" fill="none" stroke="#6b2f28" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

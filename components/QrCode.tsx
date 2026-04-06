'use client';

// Deterministic visual QR code — generates a consistent pixel grid from any string.
// Not a real QR code (won't scan), but visually authentic for UI mockups.

interface Props {
  value: string;
  size?: number;         // rendered px width/height
  moduleCount?: number;  // grid resolution (default 21, standard QR v1)
}

function hashString(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

function seededRng(seed: number) {
  let s = seed;
  return (): number => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

// Finder pattern: 7×7 block at the three corners
function isFinderPattern(row: number, col: number, n: number): boolean | null {
  const inSquare = (r: number, c: number, or: number, oc: number) => {
    const dr = r - or, dc = c - oc;
    if (dr < 0 || dr > 6 || dc < 0 || dc > 6) return null;
    // outer ring → black, inner 1px → white, center 3×3 → black
    if (dr === 0 || dr === 6 || dc === 0 || dc === 6) return true;
    if (dr === 1 || dr === 5 || dc === 1 || dc === 5) return false;
    return true;
  };
  return inSquare(row, col, 0, 0) ??
         inSquare(row, col, 0, n - 7) ??
         inSquare(row, col, n - 7, 0);
}

// Timing pattern: alternating row/col 6
function isTimingPattern(row: number, col: number): boolean | null {
  if (row === 6 && col >= 8 && col < 14) return col % 2 === 0;
  if (col === 6 && row >= 8 && row < 14) return row % 2 === 0;
  return null;
}

export default function QrCode({ value, size = 120, moduleCount = 21 }: Props) {
  const rng = seededRng(hashString(value));
  const n = moduleCount;

  const modules: boolean[][] = Array.from({ length: n }, (_, row) =>
    Array.from({ length: n }, (_, col) => {
      const finder = isFinderPattern(row, col, n);
      if (finder !== null) return finder;
      const timing = isTimingPattern(row, col);
      if (timing !== null) return timing;
      return rng() > 0.45;
    })
  );

  const cell = size / n;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{ imageRendering: 'pixelated' }}
    >
      <rect width={size} height={size} fill="white" />
      {modules.flatMap((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <rect
              key={`${r}-${c}`}
              x={c * cell}
              y={r * cell}
              width={cell}
              height={cell}
              fill="#111827"
            />
          ) : null
        )
      )}
    </svg>
  );
}

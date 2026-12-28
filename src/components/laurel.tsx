import type { ReactNode } from "react";

const LEAVES = 30;
const LEAF = "M0 0 C5 -7 15 -8 23 0 C15 8 5 7 0 0 Z";

/** Leaves climb both branches in turn, from the ribbon at the foot to the open top. */
const leaves = Array.from({ length: LEAVES }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  const step = Math.floor(i / 2);
  const angle = (12 + step * 9.3) * (Math.PI / 180);
  const radius = 78;
  const x = 100 + side * Math.sin(angle) * radius;
  const y = 100 + Math.cos(angle) * radius;
  // Follow the branch, leaning outwards and inwards by turns.
  const along = side === -1 ? 180 + (angle * 180) / Math.PI : -(angle * 180) / Math.PI;
  const lean = (step % 2 === 0 ? 38 : -30) * (side === -1 ? -1 : 1);
  return { x: +x.toFixed(2), y: +y.toFixed(2), turn: +(along + lean).toFixed(1) };
});

const branch = (side: 1 | -1) => {
  const end = (146 * Math.PI) / 180;
  return `M100 178 A78 78 0 0 ${side === 1 ? 0 : 1} ${(100 + side * Math.sin(end) * 78).toFixed(1)} ${(100 + Math.cos(end) * 78).toFixed(1)}`;
};

/** The laurel from the ESG crest. Each day of study adds a leaf; thirty close the wreath. */
export function Laurel({
  count, onDark = false, fresh = false, label, className, children,
}: {
  count: number; onDark?: boolean; fresh?: boolean; label: string; className?: string; children?: ReactNode;
}) {
  const filled = count === 0 ? 0 : ((count - 1) % LEAVES) + 1;
  const empty = onDark ? "rgb(255 255 255 / 0.13)" : "#dfe4ef";
  return (
    <div className={`relative aspect-square ${className ?? ""}`}>
      <svg viewBox="0 0 200 200" role="img" aria-label={label} className="absolute inset-0 size-full">
        {([-1, 1] as const).map((side) => (
          <path key={side} d={branch(side)} fill="none" stroke={onDark ? "rgb(240 207 124 / 0.45)" : "#d9c08a"} strokeWidth="1.6" />
        ))}
        {leaves.map((leaf, i) => (
          <g key={i} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.turn})`}>
            <path
              d={LEAF}
              className={`leaf ${fresh && i === filled - 1 ? "leaf-new" : ""}`}
              fill={i < filled ? (onDark ? "#f0cf7c" : "#c9982f") : empty}
            />
          </g>
        ))}
      </svg>
      <div className="absolute inset-[24%] grid place-items-center text-center">{children}</div>
    </div>
  );
}

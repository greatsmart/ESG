import type { CSSProperties } from "react";

/** A short burst of laurel leaves behind a right answer. The parent must be positioned. */
export function Burst() {
  return (
    <span className="burst" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => (
        <i key={i} style={{ "--a": `${i * 30}deg`, "--d": `${3.2 + (i % 3) * 1.1}rem` } as CSSProperties} />
      ))}
    </span>
  );
}

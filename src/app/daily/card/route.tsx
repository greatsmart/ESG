import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { readScore } from "@/lib/visitor";

/** The picture WhatsApp shows for a shared score. */
export function GET(request: NextRequest) {
  const score = readScore(request.nextUrl.searchParams.get("s"));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#2b46e8", color: "#fff" }}>
        <div style={{ display: "flex", fontSize: 40 }}>The Exploits Study Group</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 128, lineHeight: 1, color: "#ffc629" }}>{score === null ? "Today’s five" : `${score} out of 5`}</div>
          <div style={{ display: "flex", fontSize: 56, marginTop: 24 }}>{score === null ? "Five questions. Two minutes." : "Can you beat that?"}</div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          {[0, 1, 2, 3, 4].map((n) => <div key={n} style={{ width: 88, height: 88, borderRadius: 20, background: score !== null && n < score ? "#ffc629" : "rgba(255,255,255,0.28)" }} />)}
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000" } },
  );
}

"use client";

import { useEffect, useState } from "react";
import { PLAYED_KEY } from "@/lib/visitor";

/** Sends along the daily five played before signing up. */
export function PlayedField() {
  const [played, setPlayed] = useState("");
  useEffect(() => setPlayed(localStorage.getItem(PLAYED_KEY) ?? ""), []);
  return <input type="hidden" name="played" value={played} />;
}

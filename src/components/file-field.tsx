"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { CHUNK_BYTES, FILE_TYPES, MAX_FILE_BYTES } from "@/lib/constants";
import { postJson } from "./ai-button";

export function FileField() {
  const [fileId, setFileId] = useState("");
  const [status, setStatus] = useState<{ text: string; bad?: boolean }>({ text: "PDF, JPG, PNG or WebP, up to 15 MB." });
  const turn = useRef(0);

  async function send(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const mine = ++turn.current;
    setFileId("");
    if (!file) return;
    const say = (text: string, bad = false) => { if (turn.current === mine) setStatus({ text, bad }); };
    if (!FILE_TYPES.includes(file.type)) return say("Choose a PDF, JPG, PNG or WebP file.", true);
    if (file.size > MAX_FILE_BYTES) return say("This file is larger than 15 MB. Compress it, or add a link instead.", true);
    try {
      say("Uploading, 0%");
      const { id } = await postJson("/api/files", { name: file.name, size: file.size, mime: file.type });
      const pieces = Math.ceil(file.size / CHUNK_BYTES);
      for (let i = 0; i < pieces; i++) {
        const response = await fetch(`/api/files/${id}?idx=${i}`, { method: "PUT", body: file.slice(i * CHUNK_BYTES, (i + 1) * CHUNK_BYTES) });
        if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error);
        say(`Uploading, ${Math.round(((i + 1) / pieces) * 100)}%`);
      }
      if (turn.current === mine) setFileId(String(id));
      say(`${file.name} is uploaded.`);
    } catch (error) {
      say((error as Error).message || "The upload stopped. Choose the file again.", true);
    }
  }
  return (
    <div>
      <label className="label" htmlFor="file">File</label>
      <input id="file" type="file" accept={FILE_TYPES.join(",")} onChange={send} aria-describedby="file-status" className="field file:mr-3 file:rounded file:border-0 file:bg-mist file:px-3 file:py-1.5 file:font-semibold file:text-navy" />
      <input type="hidden" name="fileId" value={fileId} />
      <p id="file-status" aria-live="polite" className={`mt-1.5 text-[0.95rem] ${status.bad ? "text-fail" : "text-soft"}`}>{status.text}</p>
    </div>
  );
}

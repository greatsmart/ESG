"use client";

import { ImagePlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { readReply } from "./ai-button";
import { Md } from "./md";

type Message = { role: "user" | "assistant"; body: string; image?: string | null };

/** Shrinks a phone photo so it sends quickly on a slow connection. */
async function shrink(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

const STARTERS = [
  "Explain osmosis with an everyday example",
  "How do I complete the square?",
  "Test me on five chemistry definitions",
  "I keep forgetting what I read. What should I change?",
];

export function Chat({ chatId, initial, draft = "", training = false }: { chatId: string | null; initial: Message[]; draft?: string; training?: boolean }) {
  const router = useRouter();
  const [id, setId] = useState(chatId);
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState(draft);
  const [photo, setPhoto] = useState<string | null>(null);
  const [keep, setKeep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ block: "end" }); }, [messages]);

  async function addPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setPhoto(await shrink(file));
      setError("");
    } catch {
      setError("This photo could not be opened. Try a JPG or PNG.");
    }
  }

  async function send(message: string) {
    if (busy || (!message.trim() && !photo)) return;
    const before = messages;
    const sentPhoto = photo;
    let reply = "";
    setBusy(true);
    setError("");
    setText("");
    setPhoto(null);
    setMessages([...before, { role: "user", body: message, image: sentPhoto }, { role: "assistant", body: "" }]);
    try {
      const response = await fetch("/api/ai/tutor", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: id, message, photo: sentPhoto?.split(",")[1], keep: training && keep }),
      });
      const newId = response.headers.get("X-Chat-Id");
      await readReply(response, (piece) => {
        reply += piece;
        setMessages((list) => [...list.slice(0, -1), { role: "assistant", body: reply }]);
      });
      if (!id && newId) {
        setId(newId);
        // Changes the address without reloading, so the reply stays on screen.
        window.history.replaceState(null, "", `/tutor/${newId}`);
        router.refresh();
      }
    } catch (e) {
      if (!reply) {
        setMessages(before);
        setText(message);
        setPhoto(sentPhoto);
      }
      setError((e as Error).message || "The message was not sent. Try again.");
    }
    setBusy(false);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send(text);
  }

  return (
    <div className="flex min-h-[70dvh] flex-col">
      <div className="flex-1 space-y-6">
        {!messages.length && (
          <div>
            <p className="text-lg">Hi, I’m Navon. Ask me about anything you are studying, or send a photo of a question.</p>
            <ul className="mt-4 flex flex-wrap gap-2">{STARTERS.map((s) => <li key={s}><button className="btn btn-line text-left font-normal!" onClick={() => send(s)}>{s}</button></li>)}</ul>
          </div>
        )}
        {messages.map((m, i) => m.role === "user" ? (
          <div key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-biro px-4 py-3 text-white">
            {/* eslint-disable-next-line @next/next/no-img-element -- a private photo or a local preview */}
            {m.image && <img src={m.image} alt="The photo you sent" className="mb-2 max-h-64 rounded" />}
            <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.body}</p>
          </div>
        ) : (
          <div key={i} className="panel max-w-[68ch]">{m.body ? <Md>{m.body}</Md> : <p className="hint" role="status">Working through it…</p>}</div>
        ))}
        <div ref={end} className="scroll-mb-48" />
      </div>
      <form onSubmit={submit} className="sticky bottom-20 mt-6 rounded-2xl border-2 border-navy/30 bg-white p-3 lg:bottom-4">
        <p aria-live="polite" className="text-fail">{error}</p>
        {photo && (
          <div className="relative mb-2 w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local preview */}
            <img src={photo} alt="Photo to send" className="h-24 rounded border border-line" />
            <button type="button" onClick={() => setPhoto(null)} aria-label="Remove photo" className="absolute -right-3 -top-3 grid size-8 place-items-center rounded-full bg-navy text-white"><X size={16} /></button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={input} type="file" accept="image/*" className="hidden" onChange={addPhoto} aria-label="Add a photo" />
          <button type="button" className="btn btn-line px-3!" onClick={() => input.current?.click()} aria-label="Add a photo of a question"><ImagePlus size={20} /></button>
          <textarea className="field max-h-48 flex-1 resize-none field-sizing-content" rows={1} value={text} maxLength={6000} onChange={(e) => setText(e.target.value)} aria-label="Your question" placeholder="Type your question"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia("(pointer: fine)").matches) { e.preventDefault(); void send(text); } }} />
          <button className="btn btn-main" disabled={busy || (!text.trim() && !photo)}>Send</button>
        </div>
        {training && (
          <div className="mt-2 text-sm">
            <label className="flex items-start gap-2"><input type="checkbox" className="mt-0.5 size-4 shrink-0" checked={keep} onChange={(e) => setKeep(e.target.checked)} />Help train Navon with my new messages in this chat</label>
            <details className="ml-6"><summary className="cursor-pointer underline">What this means</summary>
              <p>This is your choice, and Navon works the same without it. If you are under 18, ask a parent or guardian first. We keep the questions you type and Navon’s answers for up to a year, with those of our owner’s other projects, to train and improve Navon. We never keep photos or your name. A code stands in for your account. Leave out names, phone numbers and addresses. Deleting your account deletes these too, but a copy already used for training can’t be taken back.</p>
            </details>
          </div>
        )}
      </form>
    </div>
  );
}

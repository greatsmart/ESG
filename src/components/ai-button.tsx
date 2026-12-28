"use client";

import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

export async function postJson(url: string, body: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
    .catch(() => null);
  if (!response) throw new Error("You appear to be offline. Check your connection and try again.");
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "That did not work. Try again in a moment.");
  return data;
}

/** Reads a streamed AI reply: one JSON object on each line. */
export async function readReply(response: Response, onText: (text: string) => void) {
  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error ?? "That did not work. Try again in a moment.");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  let done = false;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    const lines = (rest + part.value).split("\n");
    rest = lines.pop()!;
    for (const line of lines) {
      const item = JSON.parse(line);
      if (item.error) throw new Error(item.error);
      if (item.text) onText(item.text);
      if (item.done) done = true;
    }
  }
  if (!done) throw new Error("The connection dropped before the reply was finished. Try again.");
}

type Props = { url: string; body?: Record<string, unknown>; label: string; busy: string; goTo?: string };

function useAi({ url, body, goTo }: Props) {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });
  async function run(extra: Record<string, unknown> = {}) {
    setState({ busy: true });
    try {
      const data = await postJson(url, { ...body, ...extra });
      if (goTo) router.push(goTo.replace(":id", String(data.id)));
      router.refresh();
      setState({ busy: Boolean(goTo) });
    } catch (error) {
      setState({ busy: false, error: (error as Error).message });
    }
  }
  return { ...state, run };
}

export function AiButton({ auto = false, className = "btn-line", ...props }: Props & { auto?: boolean; className?: string }) {
  const { busy, error, run } = useAi(props);
  const started = useRef(false);
  useEffect(() => {
    if (!auto || started.current) return;
    started.current = true;
    void run();
  });
  return (
    <div>
      <button className={`btn ${className}`} disabled={busy} onClick={() => run()}><Sparkles size={18} aria-hidden />{busy ? `${props.busy}…` : props.label}</button>
      <p aria-live="polite" className="text-fail">{error}</p>
    </div>
  );
}

export function AiForm({ children, ...props }: Props & { children: ReactNode }) {
  const { busy, error, run } = useAi(props);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(Object.fromEntries(new FormData(event.currentTarget)));
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      {children}
      <button className="btn btn-main" disabled={busy}><Sparkles size={18} aria-hidden />{busy ? `${props.busy}…` : props.label}</button>
      <div aria-live="polite">
        {busy && <p className="hint">This usually takes under a minute. Keep the page open.</p>}
        {error && <p className="rounded-md bg-failbg px-3.5 py-2.5 text-fail">{error}</p>}
      </div>
    </form>
  );
}

export const AiOff = () => (
  <p className="rounded-md border border-line bg-white px-4 py-3">AI help is not switched on for this site yet. An admin can add the key in the site’s settings.</p>
);

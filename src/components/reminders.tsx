"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { turnOffReminders, turnOnReminders } from "@/app/actions/reminders";

type State = "checking" | "off" | "on" | "blocked" | "unsupported" | "dismissed";
const LATER = "esg-remind-later";
const CALENDAR = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=ESG%20daily%20five&details=Five%20questions%2C%20two%20minutes.&dates=20270101T180000/20270101T181000&ctz=Africa/Lagos&recur=RRULE:FREQ%3DDAILY";

/** Asks once on the home page, and stays available in the profile. */
export function Reminders({ publicKey, always = false }: { publicKey: string; always?: boolean }) {
  const [state, setState] = useState<State>("checking");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      if (!always && localStorage.getItem(LATER)) return setState("dismissed");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return setState("unsupported");
      if (Notification.permission === "denied") return setState("blocked");
      const worker = await navigator.serviceWorker.getRegistration("/");
      setState((await worker?.pushManager.getSubscription()) ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, [always]);

  async function turnOn() {
    setBusy(true);
    setError("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") return setState(permission === "denied" ? "blocked" : "off");
      await navigator.serviceWorker.register("/sw.js");
      const worker = await navigator.serviceWorker.ready;
      const device = await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
      if (!(await turnOnReminders(device.toJSON()))) {
        await device.unsubscribe();
        throw new Error();
      }
      setState("on");
    } catch {
      setError("Reminders could not be turned on. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setError("");
    try {
      const device = await (await navigator.serviceWorker.getRegistration("/"))?.pushManager.getSubscription();
      if (device) {
        await turnOffReminders(device.endpoint);
        await device.unsubscribe();
      }
      setState("off");
    } catch {
      setError("Reminders could not be turned off. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "checking" || state === "dismissed" || (!always && (state === "on" || state === "blocked"))) return null;
  return (
    <section className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-pink p-5 text-deep sm:p-6">
      <div className="max-w-[52ch]">
        <h2 className="flex items-center gap-2.5"><Bell size={22} aria-hidden />{state === "on" ? "Reminders are on" : "Don’t lose your streak by accident"}</h2>
        <p className="mt-1.5">
          {state === "on" ? "You get one message in the evening if you have not studied, and one when somebody replies to your post."
            : state === "blocked" ? "Your browser is blocking messages from this site. Allow notifications in its site settings, then come back."
            : state === "unsupported" ? "This browser cannot send reminders. On an iPhone, add ESG to your home screen first and open it from there. Or put a daily reminder in your calendar."
            : "Get one message in the evening, only on days you have not studied yet, and one when somebody replies to your post."}
        </p>
        {error && <p role="alert" className="mt-2 font-semibold text-fail">{error}</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        {state === "off" && <button className="btn btn-navy" disabled={busy} onClick={turnOn}>{busy ? "Turning on…" : "Remind me"}</button>}
        {state === "on" && <button className="btn btn-line" disabled={busy} onClick={turnOff}>Turn off</button>}
        {state === "unsupported" && <a className="btn btn-navy" href={CALENDAR} target="_blank" rel="noopener">Add to Google Calendar</a>}
        {!always && <button className="btn hover:underline" onClick={() => { localStorage.setItem(LATER, "1"); setState("dismissed"); }}>Not now</button>}
      </div>
    </section>
  );
}

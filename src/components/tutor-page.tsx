import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import type { ReactNode } from "react";
import { deleteChat } from "@/app/actions/study";
import { getDb } from "@/db";
import { chats } from "@/db/schema";
import { aiReady } from "@/lib/ai";
import { AiOff } from "./ai-button";

export async function TutorPage({ userId, current, children }: { userId: string; current?: string; children: ReactNode }) {
  const db = await getDb();
  const list = await db.select().from(chats).where(eq(chats.userId, userId)).orderBy(desc(chats.createdAt)).limit(25);
  const links = (
    <ul className="space-y-1">{list.map((c) => <li key={c.id}><Link href={`/tutor/${c.id}`} aria-current={c.id === current ? "page" : undefined} className="block truncate rounded px-2 py-2 hover:bg-white aria-[current=page]:bg-white aria-[current=page]:font-semibold">{c.title}</Link></li>)}</ul>
  );
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_14rem]">
      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1>Navon, your AI tutor</h1>{current && <div className="flex flex-wrap items-start gap-3"><Link href="/tutor" className="btn btn-line">New chat</Link>
          <details><summary className="btn text-fail hover:underline">Delete</summary><form action={deleteChat} className="mt-2"><input type="hidden" name="id" value={current} /><button className="btn btn-line text-fail">Delete this chat and its photos</button></form></details></div>}</div>
        {list.length > 0 && <details className="mb-5 lg:hidden"><summary className="link min-h-11 py-2">Earlier chats</summary>{links}</details>}
        {aiReady() || current ? children : <AiOff />}
        <p className="hint mt-3">Navon is an AI and can make mistakes. Check important answers.</p>
      </div>
      {list.length > 0 && <aside className="hidden lg:block"><h2 className="mb-2 text-xl!">Earlier chats</h2>{links}</aside>}
    </div>
  );
}

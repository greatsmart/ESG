import { and, asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Chat } from "@/components/chat";
import { TutorPage } from "@/components/tutor-page";
import { getDb } from "@/db";
import { chatMessages, chats } from "@/db/schema";
import { isMinor } from "@/lib/age";
import { requireUser } from "@/lib/auth";
import { today } from "@/lib/dates";
import { isId } from "@/lib/ids";
import { trainingOn } from "@/lib/navon-training";

export const metadata: Metadata = { title: "Navon, AI tutor" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const db = await getDb();
  const [chat] = isId(id) ? await db.select().from(chats).where(and(eq(chats.id, id), eq(chats.userId, user.id))) : [];
  if (!chat) notFound();
  const list = await db.select().from(chatMessages).where(eq(chatMessages.chatId, id)).orderBy(asc(chatMessages.createdAt));
  return (
    <TutorPage userId={user.id} current={id}>
      <Chat key={id} chatId={id} training={trainingOn() && !isMinor(user, today())} initial={list.map((m) => ({ role: m.role, body: m.body, image: m.imageId && `/api/files/${m.imageId}` }))} />
    </TutorPage>
  );
}

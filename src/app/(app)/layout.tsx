import type { ReactNode } from "react";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { Nav } from "@/components/nav";
import { isStaff, requireUser } from "@/lib/auth";
import { needsConfirm, waitingCount } from "@/lib/trust";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <header className="bg-navy text-white">
        <div className="px-4 py-3 lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto lg:py-6">
          <div className="lg:mb-7 lg:px-2"><Brand href="/home" dark /></div>
          <Nav staff={user.staffRole !== "member"} waiting={isStaff(user) ? await waitingCount() : 0} />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
        {needsConfirm(user) && <p className="mb-6 rounded-xl bg-foil px-4 py-3 text-deep">Confirm your email to post and share. The link is in your inbox. <Link className="link" href="/profile#email">Send a new one</Link></p>}
        {children}
      </main>
    </div>
  );
}

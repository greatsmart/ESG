"use client";

import {
  BookOpen, CalendarCheck, ClipboardList, House, Layers, LogOut, Menu, MessageCircleQuestion, Shield, Sparkles, Trophy, UserRound, X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { signOut } from "@/app/actions/account";

const LINKS = [
  ["/home", "Home", House],
  ["/practice", "Practice", ClipboardList],
  ["/library", "Library", BookOpen],
  ["/board", "Board", MessageCircleQuestion],
  ["/tutor", "Navon", Sparkles],
  ["/flashcards", "Flashcards", Layers],
  ["/plan", "Study plan", CalendarCheck],
  ["/leaderboard", "Leaderboard", Trophy],
  ["/profile", "Profile", UserRound],
] as const;

export function Nav({ staff, waiting }: { staff: boolean; waiting: number }) {
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => dialog.current?.close(), [path]);
  const current = (href: string) => (path === href || path.startsWith(`${href}/`) ? "page" as const : undefined);
  const links = staff ? [...LINKS, ["/admin", "Admin", Shield] as const] : LINKS;

  const list = (
    <ul className="space-y-1">
      {links.map(([href, name, Icon]) => (
        <li key={href}>
          <Link href={href} aria-current={current(href)} className="flex min-h-11 items-center gap-3 rounded-md px-3 text-white/85 hover:text-white aria-[current=page]:bg-white/12 aria-[current=page]:font-semibold aria-[current=page]:text-foil">
            <Icon size={20} aria-hidden />{name}{href === "/admin" && waiting > 0 && <span className="ml-auto rounded-full bg-foil px-2 text-sm font-bold text-deep">{waiting}<span className="sr-only"> waiting</span></span>}
          </Link>
        </li>
      ))}
      <li>
        <form action={signOut}>
          <button className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-white/85 hover:text-white"><LogOut size={20} aria-hidden />Sign out</button>
        </form>
      </li>
    </ul>
  );

  return (
    <>
      <nav aria-label="Main" className="hidden lg:block">{list}</nav>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-white/15 bg-navy pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-6">
          {LINKS.slice(0, 5).map(([href, name, Icon]) => (
            <li key={href}>
              <Link href={href} aria-current={current(href)} className="flex min-h-15 flex-col items-center justify-center gap-1 text-[0.8rem] text-white/85 aria-[current=page]:font-semibold aria-[current=page]:text-foil">
                <Icon size={21} aria-hidden />{name}
              </Link>
            </li>
          ))}
          <li>
            <button onClick={() => dialog.current?.showModal()} className="flex min-h-15 w-full flex-col items-center justify-center gap-1 text-[0.8rem] text-white/85"><Menu size={21} aria-hidden />More</button>
          </li>
        </ul>
      </nav>
      <dialog ref={dialog} aria-label="All pages" className="mt-auto mb-0 w-full max-w-none rounded-t-lg bg-navy p-5 text-white backdrop:bg-deep/60">
        <div className="mb-2 flex justify-end">
          <button onClick={() => dialog.current?.close()} className="grid size-11 place-items-center" aria-label="Close"><X /></button>
        </div>
        {list}
      </dialog>
    </>
  );
}

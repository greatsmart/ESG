import Link from "next/link";
import type { ReactNode } from "react";
import { POLICIES_CHANGED, RUN_BY } from "@/lib/constants";
import { Brand } from "./brand";

export const POLICIES = [["/rules", "Community rules"], ["/terms", "Terms"], ["/privacy", "Privacy"]] as const;

export const PolicyLinks = ({ className = "" }: { className?: string }) => (
  <>{POLICIES.map(([href, name]) => <Link key={href} href={href} className={className}>{name}</Link>)}</>
);

export function Policy({ title, now, children }: { title: string; now: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="bg-navy px-5 py-4"><div className="mx-auto max-w-3xl"><Brand dark /></div></header>
      <main className="mx-auto max-w-3xl px-5 py-8">
        <nav aria-label="Policies" className="mb-8 flex gap-1 overflow-x-auto border-b border-line">
          {POLICIES.map(([href, name]) => <Link key={href} href={href} aria-current={href === now ? "page" : undefined} className="min-h-11 whitespace-nowrap border-b-3 border-transparent px-3 py-2 aria-[current=page]:border-gold aria-[current=page]:font-semibold aria-[current=page]:text-navy">{name}</Link>)}
        </nav>
        <h1>{title}</h1>
        <p className="hint mt-2">Last changed {POLICIES_CHANGED}. This is a draft until a lawyer has reviewed it.</p>
        <div className="policy mt-6 max-w-[68ch]">
          {children}
          <h2>Who runs ESG</h2>
          <p>{RUN_BY ?? "The name and contact address of the person responsible for ESG will be added here. Until then, message an admin in the WhatsApp group."}</p>
        </div>
      </main>
    </div>
  );
}

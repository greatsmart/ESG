import type { ReactNode } from "react";
import { Brand } from "./brand";

export function Gate({ title, children, wide = false }: { title: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-dvh">
      <header className="bg-navy px-5 py-4"><div className={`mx-auto ${wide ? "max-w-2xl" : "max-w-md"}`}><Brand dark /></div></header>
      <main className={`mx-auto px-5 py-10 ${wide ? "max-w-2xl" : "max-w-md"}`}>
        <h1 className="mb-6">{title}</h1>
        {children}
      </main>
    </div>
  );
}

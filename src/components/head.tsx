import type { ReactNode } from "react";

export function PageHead({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div><h1>{title}</h1>{children && <div className="mt-2 max-w-[62ch]">{children}</div>}</div>
      {action}
    </div>
  );
}

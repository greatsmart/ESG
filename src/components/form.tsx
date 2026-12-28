"use client";

import {
  createContext, startTransition, useActionState, useContext, useEffect, useRef, type FormEvent, type ReactNode,
} from "react";

export type FormState = { error?: string; ok?: string } | undefined;
type FormAction = (state: FormState, data: FormData) => Promise<FormState>;

const Pending = createContext(false);

export function Notice({ state }: { state: FormState }) {
  return (
    <div aria-live="polite">
      {state?.error && <p className="rounded-md bg-failbg px-3.5 py-2.5 text-fail">{state.error}</p>}
      {state?.ok && <p className="rounded-md bg-passbg px-3.5 py-2.5 text-pass">{state.ok}</p>}
    </div>
  );
}

export function Submit({ children, className = "btn-main", busy = "Saving" }: { children: ReactNode; className?: string; busy?: string }) {
  const pending = useContext(Pending);
  return <button className={`btn ${className}`} disabled={pending}>{pending ? `${busy}…` : children}</button>;
}

/** A form that shows what the server said underneath its fields. */
export function ActionForm({ action, children, className = "space-y-5" }: { action: FormAction; children: ReactNode; className?: string }) {
  const [state, run, pending] = useActionState(action, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);

  // React clears a form after its action. Sending it by hand keeps what was typed if there is an error.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => run(data));
  }
  return (
    <Pending value={pending}>
      <form ref={form} className={className} action={run} onSubmit={submit}>
        {children}
        <Notice state={state} />
      </form>
    </Pending>
  );
}

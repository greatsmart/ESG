"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { signUp } from "@/app/actions/account";
import { ageFrom } from "@/lib/age";
import { today } from "@/lib/dates";
import { ActionForm, Submit } from "./form";
import { ProfileFields } from "./profile-fields";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** Starts with the date of birth, checked on this device. A child under 13 stops here and nothing is sent. */
export function SignUpForm({ children }: { children: ReactNode }) {
  const [born, setBorn] = useState("");
  const [step, setStep] = useState<"age" | "child" | "teen" | "adult">("age");
  const [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (step !== "age") title.current?.focus(); }, [step]);

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const two = (name: string) => String(form.get(name) ?? "").trim().padStart(2, "0");
    const date = `${String(form.get("year")).trim()}-${two("month")}-${two("day")}`;
    const age = ageFrom(date, today());
    if (age.is === "wrong") return setError("Check the day, month and year.");
    setBorn(age.is === "child" ? "" : date);
    setError("");
    setStep(age.is);
  }

  if (step === "child") {
    return (
      <div className="space-y-4">
        <h2 ref={title} tabIndex={-1} className="outline-none">You can’t join ESG yet</h2>
        <p>ESG is for people aged 13 and over. We haven’t kept anything you typed.</p>
        <p>You can still play <Link className="link" href="/daily">today’s five questions</Link> and read the <Link className="link" href="/questions">practice questions</Link>. Neither needs an account.</p>
      </div>
    );
  }
  if (step === "age") {
    return (
      <form className="space-y-5" onSubmit={check} noValidate>
        <fieldset>
          <legend className="label">What is your date of birth?</legend>
          <p className="hint mb-3">Only to check your age. We don’t keep the date.</p>
          <div className="grid grid-cols-[4.5rem_1fr_5.5rem] gap-3">
            <label><span className="hint">Day</span><input className="field" name="day" inputMode="numeric" autoComplete="bday-day" maxLength={2} aria-invalid={Boolean(error)} aria-describedby="born-error" /></label>
            <label><span className="hint">Month</span><select className="field" name="month" autoComplete="bday-month" defaultValue="" aria-invalid={Boolean(error)} aria-describedby="born-error"><option value="" disabled>Choose</option>{MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}</select></label>
            <label><span className="hint">Year</span><input className="field" name="year" inputMode="numeric" autoComplete="bday-year" maxLength={4} aria-invalid={Boolean(error)} aria-describedby="born-error" /></label>
          </div>
        </fieldset>
        <div id="born-error" aria-live="polite">{error && <p className="rounded-md bg-failbg px-3.5 py-2.5 text-fail">{error}</p>}</div>
        <button className="btn btn-main">Continue</button>
      </form>
    );
  }
  const policy = (href: string, name: string) => <Link className="link" href={href} target="_blank">{name}</Link>;
  return (
    <ActionForm action={signUp}>
      <h2 ref={title} tabIndex={-1} className="sr-only">Your details</h2>
      <input type="hidden" name="born" value={born} />
      {children}
      <ProfileFields />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className="label">Email</span><input className="field" type="email" name="email" autoComplete="email" required /></label>
        <label className="block"><span className="label">Password</span><input className="field" type="password" name="password" autoComplete="new-password" minLength={10} required /><span className="hint">At least 10 characters. Three or four random words work well.</span></label>
      </div>
      {step === "teen" && (
        <label className="flex items-start gap-3"><input type="checkbox" name="guardian" required className="mt-1 size-5 shrink-0 accent-navy" /><span>My parent or guardian has read the {policy("/rules", "community rules")} with me and agrees that I can join.</span></label>
      )}
      <label className="flex items-start gap-3"><input type="checkbox" name="agree" required className="mt-1 size-5 shrink-0 accent-navy" /><span>I agree to the {policy("/terms", "terms")} and {policy("/rules", "community rules")}, and have read the {policy("/privacy", "privacy policy")}.</span></label>
      <Submit busy="Creating your account">Create account</Submit>
    </ActionForm>
  );
}

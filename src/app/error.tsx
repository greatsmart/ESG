"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-lg px-5 py-24 space-y-4">
      <h1>This page did not load</h1>
      <p>Your work is saved. Check your connection, then try again.</p>
      <button className="btn btn-main" onClick={reset}>Try again</button>
    </main>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-5 py-24 space-y-4">
      <h1>This page is not here</h1>
      <p>It may have been removed, or the link may be incomplete.</p>
      <Link className="btn btn-main" href="/home">Go to your dashboard</Link>
    </main>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Policy } from "@/components/policy";

export const metadata: Metadata = { title: "Terms", description: "The terms for using The Exploits Study Group, in plain words.", alternates: { canonical: "/terms" } };

export default function Page() {
  return (
    <Policy title="Terms" now="/terms">
      <h2>What ESG is</h2>
      <p>A free study community: practice questions, a shared library, a question board, flashcards, study plans and Navon, an AI tutor. ESG is independent. It isn’t connected to WAEC, NECO, JAMB, any university or any other examination body.</p>
      <h2>Who can join</h2>
      <ul>
        <li>You must be 13 or older. Give your real date of birth.</li>
        <li>From 13 to 17, a parent or guardian must agree before you join.</li>
        <li>One account for each person. Keep your password to yourself.</li>
      </ul>
      <h2>What we don’t promise</h2>
      <ul>
        <li>ESG helps you prepare. It can’t promise a mark, a pass or admission.</li>
        <li>ESG’s own questions were written for practice. They aren’t real exam papers.</li>
        <li>Navon is an AI and can be wrong, and so can other members. Check important answers in your textbook or with a teacher.</li>
        <li>Parts of the site can be down, limited or changed.</li>
      </ul>
      <h2>What you post</h2>
      <ul>
        <li>It stays yours. You let ESG show it to members until you delete it.</li>
        <li>Share only what you have the right to share. If something of yours was uploaded without permission, use Report or message an admin, and we will take it down.</li>
        <li>Follow the <Link className="link" href="/rules">community rules</Link>.</li>
      </ul>
      <h2>Adverts</h2>
      <p>ESG shows adverts for Solvaura, which is run by the same owner. They are marked as adverts.</p>
      <h2>Leaving</h2>
      <p>You can delete your account from your profile at any time. We can remove posts or close accounts that break the rules.</p>
      <p>Nothing here takes away rights that the law gives you or your parents.</p>
    </Policy>
  );
}

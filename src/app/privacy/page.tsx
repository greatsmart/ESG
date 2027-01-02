import type { Metadata } from "next";
import Link from "next/link";
import { Policy } from "@/components/policy";
import { aiReady } from "@/lib/ai";
import { mailOn } from "@/lib/mail";
import { trainingOn } from "@/lib/navon-training";

export const metadata: Metadata = { title: "Privacy policy", description: "What ESG keeps, who can see it, every company it goes to, and how to delete it.", alternates: { canonical: "/privacy" } };

export default function Page() {
  const services = [
    ["Vercel, United States", "Your internet address, browser and the pages you ask for", "Runs the website"],
    ["Supabase, stored in Ireland", "Your account, posts, files, progress and chats", "Keeps the site’s data"],
    aiReady() && ["Anthropic, United States", "What you write or send to Navon, your exam, course and subjects, whether you are under 18, and library files you use with AI. Never your name or email", "Answers as Navon"],
    trainingOn() && ["Railway, United States", "Questions and answers an adult chose to share for training", "Keeps Navon’s training chats for our owner"],
    mailOn() && ["Resend, United States", "Your email address and the emails we send you", "Delivers our emails"],
    ["Google, Apple, Mozilla or Microsoft", "A short reminder text, if you turn reminders on", "Brings reminders to your phone"],
    ["Have I Been Pwned, Australia", "Five characters from a scrambled copy of a new password, never the password", "Warns you if a password has leaked"],
  ].filter(Boolean) as string[][];
  return (
    <Policy title="Privacy policy" now="/privacy">
      <p>In short: we keep what ESG needs to work, we don’t sell it, we don’t track you with adverts, and you can delete it yourself.</p>
      <h2>What we ask for, and why</h2>
      <ul>
        <li>Your name, email address and a password, to give you an account. A nickname is fine.</li>
        <li>Your date of birth, to check your age. We don’t keep the date.</li>
        <li>Your exam, subjects, course and exam date, to choose questions and plans for you. The course and date are optional.</li>
        <li>What you do here: answers, points, streaks, flashcards, plans, posts, uploads and chats with Navon.</li>
      </ul>
      <h2 id="age">Children and teenagers</h2>
      <p>Nobody under 13 can join. If the date of birth shows someone is under 13, sign-up stops on their own device and nothing is sent or kept.</p>
      <p>From 13 to 17, a parent or guardian must agree first. We keep that they agreed, and the month the member turns 18, so that training Navon stays closed to them and Navon answers with their age in mind. For adults we keep nothing about age.</p>
      <p>A parent or guardian can ask us to show or delete what we keep about their child. If you believe a child under 13 has an account, tell an admin and we will delete it.</p>
      <h2>Who can see what</h2>
      <ul>
        <li><strong>Other members</strong> see your name, your posts and replies, the decks and files you share, and your level, exam and weekly points on the leaderboard. You can hide yourself from the leaderboard in your profile.</li>
        <li><strong>Only you</strong> see your answers, plans, private decks and chats with Navon.</li>
        <li><strong>Moderators</strong> also see uploads, first posts and reports that wait for a check. <strong>Admins</strong> also see your email address. The people who run the database can reach stored data, and do so only to fix a fault, look into a report or follow the law.</li>
        <li><strong>A friend you invite</strong> sees your first name on the sign-up page.</li>
      </ul>
      <h2>Every company that receives data</h2>
      <div className="overflow-x-auto"><table>
        <thead><tr><th scope="col">Company</th><th scope="col">What it receives</th><th scope="col">Why</th></tr></thead>
        <tbody>{services.map(([name, what, why]) => <tr key={name}><th scope="row">{name}</th><td>{what}</td><td>{why}</td></tr>)}</tbody>
      </table></div>
      <p>Most of them are outside Nigeria, so your data is handled abroad.</p>
      <h2 id="navon">Navon</h2>
      <p>What you write to Navon goes to Anthropic, an AI company, so that it can answer. Leave out names, phone numbers and addresses.</p>
      {trainingOn() && <p>Members aged 18 and over can choose to share a chat to train Navon. It is off until you tick it. We then keep those questions and answers for up to a year, with those of our owner’s other projects. A code stands in for your account, and photos are never included. Deleting your account deletes them too, but a copy already used for training can’t be taken back.</p>}
      <h2>Photos</h2>
      <p>We draw every picture again before we keep it, which removes where and when it was taken. We can’t do that inside a PDF, so check a PDF before you share it.</p>
      <h2>On your device</h2>
      <p>One cookie keeps you signed in. If you play the daily five without an account, your result stays in your browser. We use no advertising or tracking cookies.</p>
      <h2>Keeping it safe</h2>
      <p>Passwords are stored scrambled. Moderators and admins need a second code. We use your internet address only to limit sign-in and sign-up attempts, and remove it within two days.</p>
      <h2>How long we keep it, and deleting it</h2>
      <p>We keep your account until you delete it, under Delete your account in your <Link className="link" href="/profile">profile</Link>. That removes your details, progress, chats, the photos you sent Navon, private decks and anything still waiting for a check. Posts and library files that others use stay without your name, unless you tick the box to remove them as well.</p>
      <p>Backup copies are kept scrambled and are replaced over time, so a deleted account can remain in an old backup for a while.</p>
      <h2>Your rights</h2>
      <p>You can ask for a copy of what we keep about you, have it corrected or deleted, or object to how it is used. In Nigeria you can also complain to the Nigeria Data Protection Commission.</p>
    </Policy>
  );
}

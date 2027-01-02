import type { Metadata } from "next";
import { Policy } from "@/components/policy";
import { SITE } from "@/lib/constants";

export const metadata: Metadata = { title: "Community rules", description: "How we treat each other in The Exploits Study Group.", alternates: { canonical: "/rules" } };

export default function Page() {
  return (
    <Policy title="Community rules" now="/rules">
      <p>{SITE.motto}. That only works if everybody here is safe and treated well.</p>
      <h2>Be good to each other</h2>
      <ul>
        <li>No insults, bullying, threats, or hate about anybody’s tribe, religion, sex, disability or background. No question is too basic.</li>
        <li>Nothing sexual, violent or frightening. Many members are under 18.</li>
        <li>No advertising, betting, get-rich schemes or repeated posts.</li>
      </ul>
      <h2>Stay safe</h2>
      <ul>
        <li>Use a first name or nickname. Keep your phone number, home address, school and passwords out of posts and photos.</li>
        <li>Nobody from ESG will ever ask for your password, a code or money.</li>
        <li>Don’t ask another member for private photos, personal details or a private meeting. Adults must not ask under-18s to move to a private chat.</li>
        <li>If somebody makes you uncomfortable, stop answering, report it and tell an adult you trust.</li>
        <li>In the WhatsApp group, every member can see your phone number. If you are under 18, ask a parent or guardian before you join it. You can use this website without it.</li>
      </ul>
      <h2>Study honestly</h2>
      <ul>
        <li>No leaked papers, “expo” or answers for an exam that hasn’t finished. Past papers are welcome once the exam is over.</li>
        <li>Share only what you have the right to share. Link to a book that is sold instead of uploading it.</li>
        <li>Say where a question comes from if you know. Don’t call something a real past question when you aren’t sure.</li>
      </ul>
      <h2>How we check</h2>
      <ul>
        <li>A moderator looks at a new member’s first three posts, replies or shared decks, and at every library upload, before others see them.</li>
        <li>Use Report on anything that breaks these rules. When several members report something, it is hidden until a person has looked.</li>
        <li>We can remove a post or close an account. For a mistake, we explain it first. For harm to a young person, we act straight away and may tell the police.</li>
        <li>If you think we got it wrong, message an admin in the WhatsApp group.</li>
      </ul>
    </Policy>
  );
}

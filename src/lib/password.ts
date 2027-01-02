import { createHash } from "node:crypto";

export const MIN_PASSWORD = 10;

/** Why a password is not good enough, or null when it is. */
export async function passwordProblem(password: string, personal: string[] = []): Promise<string | null> {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters for the password. Three or four random words work well.`;
  if (password.length > 200) return "Keep the password under 200 characters.";
  const plain = password.toLowerCase();
  const words = personal.flatMap((p) => p.toLowerCase().split(/[^\p{L}\p{N}]+/u)).filter((word) => word.length >= 4);
  if (words.some((word) => plain.includes(word) && plain.length - word.length < 6)) return "Leave your name and email out of the password.";
  if (new Set(plain).size < 5) return "That password is too easy to guess. Try a longer one.";
  if (await wasLeaked(password)) return "That password has appeared in a leak from another website, so criminals try it first. Choose a different one.";
  return null;
}

/** Asks Have I Been Pwned. Only the first five letters of a scrambled copy leave this server, never the password. */
async function wasLeaked(password: string) {
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
  try {
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, {
      headers: { "Add-Padding": "true" }, signal: AbortSignal.timeout(2500), cache: "no-store",
    });
    if (!response.ok) return false;
    return (await response.text()).split("\n").some((line) => {
      const [rest, times] = line.trim().split(":");
      return rest === hash.slice(5) && Number(times) > 0;
    });
  } catch {
    return false; // Their service being slow or down should not stop anyone from joining.
  }
}

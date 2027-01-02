/**
 * Works out what may be kept from a date of birth. Nobody under 13 can join. For someone aged 13 to 17 only the
 * first day of the month after they turn 18 is kept, and for adults nothing at all.
 */
export type Age = { is: "wrong" } | { is: "child" } | { is: "teen"; adultFrom: string } | { is: "adult" };

export function ageFrom(born: string, today: string): Age {
  const [, y, m, d] = born.match(/^(\d{4})-(\d\d)-(\d\d)$/)?.map(Number) ?? [];
  if (!y || !m || !d) return { is: "wrong" };
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d || born > today || y < Number(today.slice(0, 4)) - 120) return { is: "wrong" };
  const birthday = (years: number) => new Date(Date.UTC(y + years, m - 1, d)).toISOString().slice(0, 10);
  if (birthday(18) <= today) return { is: "adult" };
  if (birthday(13) > today) return { is: "child" };
  return { is: "teen", adultFrom: new Date(Date.UTC(y + 18, m, 1)).toISOString().slice(0, 10) };
}

export const isMinor = (user: { adultFrom: string | null }, today: string) => Boolean(user.adultFrom && user.adultFrom > today);

/** One mailbox, one account: Gmail ignores dots and anything after a plus. */
export function emailKey(email: string) {
  const plain = email.trim().toLowerCase();
  const at = plain.lastIndexOf("@");
  const [name, host] = [plain.slice(0, at), plain.slice(at + 1)];
  return host === "gmail.com" || host === "googlemail.com" ? `${name.split("+")[0]!.replaceAll(".", "")}@gmail.com` : plain;
}

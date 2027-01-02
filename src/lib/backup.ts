import { createCipheriv, createDecipheriv, randomBytes, scrypt } from "node:crypto";
import { createGunzip, createGzip } from "node:zlib";
import { Readable } from "node:stream";

/**
 * A backup is one scrambled file: the mark, a salt, a nonce, then gzipped lines sealed with AES-256-GCM, and the
 * seal at the end. Each line is ["table", row]. The last line counts the rows, so a cut-off file is noticed.
 * Parents come before the rows that point to them.
 */
export const TABLES = [
  "users", "two_step", "forget_queue", "files", "file_chunks", "materials", "quizzes", "questions", "attempts", "question_stats",
  "decks", "cards", "card_reviews", "posts", "replies", "votes", "chats", "chat_messages", "plans", "xp_events", "badges",
  "reports", "push_devices", "settings",
] as const;
/** Left out on purpose: after a restore everybody signs in again, and limits start from zero. */
export const LEFT_OUT = ["sessions", "reset_tokens", "counters"];

const MARK = Buffer.from("ESGBACKUP1");
const keyFrom = (words: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) =>
  scrypt(words, salt, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => (error ? reject(error) : resolve(key))));

export async function seal(lines: AsyncIterable<string>, words: string): Promise<Readable> {
  const salt = randomBytes(16);
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", await keyFrom(words, salt), nonce);
  const gzip = createGzip();
  const source = Readable.from(lines);
  source.on("error", (error) => gzip.destroy(error));
  gzip.on("error", (error) => cipher.destroy(error));
  source.pipe(gzip).pipe(cipher);
  return Readable.from((async function* () {
    yield Buffer.concat([MARK, salt, nonce]);
    yield* cipher;
    yield cipher.getAuthTag();
  })());
}

/** Gives back the lines. Throws when the words are wrong or one byte was changed. */
export async function open(file: Buffer, words: string): Promise<string[]> {
  if (!file.subarray(0, MARK.length).equals(MARK)) throw new Error("This is not an ESG backup.");
  const at = MARK.length;
  const decipher = createDecipheriv("aes-256-gcm", await keyFrom(words, file.subarray(at, at + 16)), file.subarray(at + 16, at + 28));
  decipher.setAuthTag(file.subarray(-16));
  let plain: Buffer;
  try {
    plain = Buffer.concat([decipher.update(file.subarray(at + 28, -16)), decipher.final()]);
  } catch {
    throw new Error("The backup words are wrong, or the file is damaged.");
  }
  const parts: Buffer[] = [];
  for await (const part of Readable.from([plain]).pipe(createGunzip())) parts.push(part as Buffer);
  return Buffer.concat(parts).toString("utf8").split("\n").filter(Boolean);
}

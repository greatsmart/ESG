import { createHmac, randomBytes, randomInt } from "node:crypto";

/** Codes from an authenticator app (RFC 6238: six digits, a new one every 30 seconds). */
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function newSecret() {
  return Array.from(randomBytes(32), (byte) => LETTERS[byte % 32]).join("");
}

function bytesOf(secret: string) {
  let bits = "";
  for (const letter of secret) bits += LETTERS.indexOf(letter).toString(2).padStart(5, "0");
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
}

export function codeAt(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", bytesOf(secret)).update(counter).digest();
  const at = mac[19]! & 15;
  return String((mac.readUInt32BE(at) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

/** The time step a code belongs to, or null. A step that was used before is refused. */
export function stepOf(secret: string, code: string, lastStep: number, now = Date.now()) {
  const step = Math.floor(now / 30_000);
  // One step either way, for phones whose clock is a little off.
  return [step, step - 1, step + 1].find((s) => s > lastStep && codeAt(secret, s) === code) ?? null;
}

export const keyAddress = (secret: string, account: string) =>
  `otpauth://totp/${encodeURIComponent(`ESG:${account}`)}?secret=${secret}&issuer=ESG`;

export const newSpareCodes = () => Array.from({ length: 8 }, () =>
  Array.from({ length: 10 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[randomInt(31)]).join(""));

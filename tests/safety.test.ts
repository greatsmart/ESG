import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { ageFrom, emailKey, isMinor } from "@/lib/age";
import { getTableName, is, Table } from "drizzle-orm";
import * as schema from "@/db/schema";
import { LEFT_OUT, open, seal, TABLES } from "@/lib/backup";
import { codeAt, newSecret, stepOf } from "@/lib/totp";

describe("age", () => {
  const today = "2027-01-02";
  it("stops anyone under 13, to the day", () => {
    expect(ageFrom("2014-01-03", today)).toEqual({ is: "child" });
    expect(ageFrom("2014-01-02", today)).toEqual({ is: "teen", adultFrom: "2032-02-01" });
  });
  it("keeps one month for a teenager and nothing for an adult", () => {
    expect(ageFrom("2009-01-03", today)).toEqual({ is: "teen", adultFrom: "2027-02-01" });
    expect(ageFrom("2009-01-02", today)).toEqual({ is: "adult" });
  });
  it("refuses dates that cannot be right", () => {
    for (const born of ["", "2030-01-01", "2010-02-30", "1890-01-01", "2010-13-01", "abc"]) expect(ageFrom(born, today)).toEqual({ is: "wrong" });
  });
  it("knows who is under 18", () => {
    expect(isMinor({ adultFrom: "2027-02-01" }, today)).toBe(true);
    expect(isMinor({ adultFrom: "2027-01-01" }, today)).toBe(false);
    expect(isMinor({ adultFrom: null }, today)).toBe(false);
  });
});

it("gives one mailbox one key", () => {
  expect(emailKey(" A.da.Obi+esg@GoogleMail.com ")).toBe("adaobi@gmail.com");
  expect(emailKey("ada.obi+esg@yahoo.com")).toBe("ada.obi+esg@yahoo.com");
});

describe("two-step codes", () => {
  it("matches the published examples (RFC 6238)", () => {
    const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    expect(codeAt(secret, Math.floor(59 / 30))).toBe("287082");
    expect(codeAt(secret, Math.floor(1111111109 / 30))).toBe("081804");
    expect(codeAt(secret, Math.floor(20000000000 / 30))).toBe("353130");
  });
  it("takes a code once, and not an old one", () => {
    const secret = newSecret();
    const now = 1_800_000_000_000;
    const step = now / 30_000;
    expect(stepOf(secret, codeAt(secret, step), 0, now)).toBe(step);
    expect(stepOf(secret, codeAt(secret, step), step, now)).toBeNull();
    expect(stepOf(secret, codeAt(secret, step - 3), 0, now)).toBeNull();
  });
});

it("opens a backup only with the right words and an untouched file", async () => {
  const parts: Buffer[] = [];
  for await (const part of await seal((async function* () { yield "one\n"; yield "two\n"; })(), "correct words here")) parts.push(part as Buffer);
  const file = Buffer.concat(parts);
  expect(await open(file, "correct words here")).toEqual(["one", "two"]);
  expect(file.includes("one")).toBe(false);
  await expect(open(file, "other words")).rejects.toThrow("wrong");
  const touched = Buffer.from(file);
  touched[60]! ^= 1;
  await expect(open(touched, "correct words here")).rejects.toThrow();
});

it("sharp drops the location when a picture is drawn again", async () => {
  const photo = await sharp({ create: { width: 20, height: 10, channels: 3, background: "red" } })
    .withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "6/1 30/1 0/1" } }).jpeg().toBuffer();
  expect((await sharp(photo).metadata()).exif).toBeDefined();
  expect((await sharp(await sharp(photo).rotate().jpeg().toBuffer()).metadata()).exif).toBeUndefined();
});

it("backs up every table, or leaves it out on purpose", () => {
  const all = Object.values(schema).filter((t) => is(t, Table)).map((t) => getTableName(t as Table));
  expect([...TABLES, ...LEFT_OUT].sort()).toEqual(all.sort());
});

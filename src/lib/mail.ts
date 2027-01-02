import "server-only";
import { SITE } from "./constants";

/** Emails go through Resend, once the owner has a domain. Until both settings exist, the site works without email. */
export const mailOn = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

const safe = (value: string) => value.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

async function send(to: string, subject: string, lines: string[], button: string, path: string, end: string) {
  const link = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}${path}`;
  const html = `<div style="font:16px/1.6 sans-serif;color:#10214a;max-width:34rem">${lines.map((l) => `<p>${safe(l)}</p>`).join("")}<p><a href="${safe(link)}" style="display:inline-block;background:#2b46e8;color:#fff;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:bold">${safe(button)}</a></p><p>${safe(end)}</p></div>`;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to, subject, html, text: [...lines, `${button}: ${link}`, end].join("\n\n") }),
    });
    if (!response.ok) console.error("Email not sent", response.status);
    return response.ok;
  } catch (error) {
    console.error("Email not sent", (error as Error).name);
    return false;
  }
}

export const sendConfirm = (to: string, token: string) => send(to, `Confirm your email for ${SITE.short}`,
  ["One tap and your account is ready for posting on the board."], "Confirm my email", `/confirm/${token}`,
  "The link lasts two days. If you did not join ESG, ignore this and nothing happens.");

export const sendReset = (to: string, token: string) => send(to, `Set a new ${SITE.short} password`,
  ["Somebody asked for a new password for this account."], "Set a new password", `/reset/${token}`,
  "The link works once and lasts one hour. If it was not you, ignore this and your password stays the same.");

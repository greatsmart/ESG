import "server-only";
import type { User } from "@/db/schema";
import { AiError } from "./ai";
import { currentUser } from "./auth";

export const fail = (error: string, status = 400) => Response.json({ error }, { status });

/** Wraps a signed-in POST: checks the sender's site, the account and the JSON body. */
export function signedPost<C>(handler: (user: User, body: Record<string, unknown>, context: C) => Promise<Response>) {
  return async (request: Request, context: C) => {
    const origin = request.headers.get("origin");
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (!origin || new URL(origin).host !== host) return fail("This request came from another site.", 403);
    const user = await currentUser();
    if (!user) return fail("Sign in to continue.", 401);
    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") return fail("The request was not readable.");
    try {
      return await handler(user, body as Record<string, unknown>, context);
    } catch (error) {
      if (error instanceof AiError) return fail(error.message, error.status);
      console.error(error);
      return fail("Something went wrong on our side. Try again in a moment.", 500);
    }
  };
}

export const text = (value: unknown, max: number) =>
  (typeof value === "string" ? value.trim().slice(0, max) : "");

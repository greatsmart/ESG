# The Exploits Study Group

The website for the ESG community: a shared library of past questions, practice sets, a question board, flashcards, study plans and Navon, an AI tutor.

## Run it on your computer

You need Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no settings at all, the site keeps its data in `./.data` and everything except AI works.

To change a setting, copy `.env.example` to `.env.local` and edit it there.

## Put it online

1. Create a Postgres database (Supabase, Neon and Railway all work) and copy its connection string. On Supabase, use the **transaction pooler** string.
2. Import this repository into Vercel and add these environment variables:

| Name | What it is for |
| --- | --- |
| `DATABASE_URL` | The connection string. Required. |
| `ANTHROPIC_API_KEY` | Turns on every AI feature. |
| `NAVON_LOG_TEXT`, `NAVON_COLLECT_URL`, `NAVON_COLLECT_KEY` | Together, let students offer a Navon chat for training. It stays off until a student ticks it. |
| `ADMIN_SETUP_CODE` | A secret of at least 12 characters that makes you the admin. |
| `NEXT_PUBLIC_SITE_URL` | The site's address, used in password reset links. |
| `UPLOAD_LIMIT_MB` | Optional. Total space for uploaded files, 200 MB unless changed. |
| `AI_MODEL`, `AI_DAILY_LIMIT`, `AI_SITE_DAILY_LIMIT` | Optional. The model, and the daily AI requests for each student (25) and the whole site (500). |

3. Deploy. The build creates the tables and adds the starter questions. Running it again is safe.
4. Create your account on the site, open `/admin/claim` and enter your setup code. Then remove `ADMIN_SETUP_CODE` from the settings.

Give preview deployments their own database, because every Vercel build applies migrations to the `DATABASE_URL` it is given.

## Two levels

The profile decides what a student gets. WAEC, JAMB and Post-UTME students get the secondary school daily five and question bank. University and professional students get the university ones (`levelOf` in `src/lib/constants.ts`). Study skills are in both. The other level stays one tap away on the Practice page. The university sets are in `src/db/seed-university.ts`.

## Bringing people in and back

- **`/daily`** lets anybody play today's five without an account. Signing up keeps the score as the first study day. Shared scores link here.
- **`/questions`** shows half of each starter set with worked answers, so search engines can find them. The sitemap lists every public page.
- **Invites:** each member has a link. Once the friend finishes a study day, both get a rest day and the member gets 50 points, for up to five friends a week.
- **Reminders** go out between 6 and 7 in the evening, Lagos time, to members who turned them on and have not studied that day. They stop after two weeks away. The signing keys are made on first use and kept in the `settings` table; deleting them cuts off every phone. Vercel runs `/api/remind` from `vercel.json`. Set `CRON_SECRET` to let only Vercel call it.
- **Growth figures** are on the Admin page.

## How it works

- **Navon**, the AI tutor, and every other AI feature live in `src/lib/ai.ts`. A failed request is given back to the student's daily allowance. The default model, Claude Opus 5.6, needs 30-day data retention on the Anthropic account.
- **Streaks and points** are in `src/lib/rules.ts`. The study day ends at midnight in Lagos.
- **Uploads** are PDFs and images up to 15 MB, stored in the database, in the `esg` schema with everything else. Members see a material once a moderator approves it.
- **Starter questions** in `src/db/seed-content.ts` were written for this site. They are not from real papers.
- **Forgotten passwords:** the site sends no email. An admin makes a one-time link on the Admin page and sends it to the member.

## Work on it

```bash
npm test              # rules and the question bank
npm run typecheck
npm run db:generate   # after changing src/db/schema.ts
```

CREATE TABLE "esg"."forget_queue" (
	"person" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "esg"."forget_queue" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "esg"."two_step" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"secret" text NOT NULL,
	"confirmed_at" timestamp with time zone,
	"last_step" integer DEFAULT 0 NOT NULL,
	"spare" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "esg"."two_step" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "esg"."decks" ADD COLUMN "approved" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "esg"."decks" ADD COLUMN "hidden" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "esg"."posts" ADD COLUMN "held" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "esg"."replies" ADD COLUMN "held" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "esg"."reset_tokens" ADD COLUMN "purpose" text DEFAULT 'reset' NOT NULL;--> statement-breakpoint
ALTER TABLE "esg"."sessions" ADD COLUMN "two_step_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "esg"."users" ADD COLUMN "email_key" text;--> statement-breakpoint
ALTER TABLE "esg"."users" ADD COLUMN "email_confirmed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "esg"."users" ADD COLUMN "adult_from" date;--> statement-breakpoint
ALTER TABLE "esg"."users" ADD COLUMN "guardian_agreed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "esg"."users" ADD COLUMN "terms_agreed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "esg"."two_step" ADD CONSTRAINT "two_step_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "esg"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "reports_one_each_idx" ON "esg"."reports" USING btree ("reporter_id","target_id");--> statement-breakpoint
ALTER TABLE "esg"."users" ADD CONSTRAINT "users_email_key_unique" UNIQUE("email_key");--> statement-breakpoint
UPDATE "esg"."users" SET "email_key" = CASE
  WHEN split_part(lower("email"), '@', 2) IN ('gmail.com', 'googlemail.com')
    THEN replace(split_part(split_part(lower("email"), '@', 1), '+', 1), '.', '') || '@gmail.com'
  ELSE lower("email") END;--> statement-breakpoint
-- Files left behind by accounts deleted before this, and not part of the library.
DELETE FROM "esg"."files" f WHERE f."owner_id" IS NULL AND NOT EXISTS (SELECT 1 FROM "esg"."materials" m WHERE m."file_id" = f."id");--> statement-breakpoint
ALTER TABLE "esg"."__drizzle_migrations" ENABLE ROW LEVEL SECURITY;

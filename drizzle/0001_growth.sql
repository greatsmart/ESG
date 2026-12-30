CREATE TABLE "esg"."push_devices" (
	"endpoint" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "esg"."push_devices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "esg"."settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "esg"."settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "esg"."users" ADD COLUMN "invite_code" text;--> statement-breakpoint
ALTER TABLE "esg"."users" ADD COLUMN "invited_by" uuid;--> statement-breakpoint
ALTER TABLE "esg"."users" ADD COLUMN "reminded_on" date;--> statement-breakpoint
ALTER TABLE "esg"."push_devices" ADD CONSTRAINT "push_devices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "esg"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "push_devices_user_idx" ON "esg"."push_devices" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "esg"."users" ADD CONSTRAINT "users_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "esg"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "users_invited_by_idx" ON "esg"."users" USING btree ("invited_by");--> statement-breakpoint
ALTER TABLE "esg"."users" ADD CONSTRAINT "users_invite_code_unique" UNIQUE("invite_code");
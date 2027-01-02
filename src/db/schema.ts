import { sql } from "drizzle-orm";
import {
  boolean, customType, date, index, integer, jsonb, pgSchema, primaryKey,
  text, timestamp, uniqueIndex, uuid, type AnyPgColumn,
} from "drizzle-orm/pg-core";

/** ESG keeps to its own schema, so it can share a database with other apps. */
export const esg = pgSchema("esg");

const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
});
const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export type Role = "member" | "moderator" | "admin";
export type PlanData = {
  overview: string;
  weeks: { title: string; focus: string; tasks: { subject: string; task: string; minutes: number }[] }[];
};

export const users = esg.table("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  /** The address in its plainest form, so one mailbox opens one account. */
  emailKey: text("email_key").unique(),
  emailConfirmedAt: timestamp("email_confirmed_at", { withTimezone: true }),
  passwordHash: text("password_hash").notNull(),
  role: text("role").$type<Role>().notNull().default("member"),
  suspended: boolean("suspended").notNull().default(false),
  track: text("track").notNull(),
  subjects: jsonb("subjects").$type<string[]>().notNull().default([]),
  course: text("course").notNull().default(""),
  examDate: date("exam_date"),
  onLeaderboard: boolean("on_leaderboard").notNull().default(true),
  xp: integer("xp").notNull().default(0),
  streak: integer("streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  studyDays: integer("study_days").notNull().default(0),
  restDays: integer("rest_days").notNull().default(1),
  lastStudyDay: date("last_study_day"),
  inviteCode: text("invite_code").unique(),
  invitedBy: uuid("invited_by").references((): AnyPgColumn => users.id, { onDelete: "set null" }),
  remindedOn: date("reminded_on"),
  /** Only for members who joined under 18: the first day of the month after they turn 18. The date of birth is never kept. */
  adultFrom: date("adult_from"),
  guardianAgreedAt: timestamp("guardian_agreed_at", { withTimezone: true }),
  termsAgreedAt: timestamp("terms_agreed_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("users_invited_by_idx").on(t.invitedBy)]).enableRLS();

export const sessions = esg.table("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  /** When this device last gave a two-step code. Staff powers need a recent one. */
  twoStepAt: timestamp("two_step_at", { withTimezone: true }),
}, (t) => [index("sessions_user_idx").on(t.userId)]).enableRLS();

/** The code app of a moderator or admin. */
export const twoStep = esg.table("two_step", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  secret: text("secret").notNull(),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  /** The time step of the last code used, so a code works once. */
  lastStep: integer("last_step").notNull().default(0),
  /** Scrambled spare codes that are still unused. */
  spare: jsonb("spare").$type<string[]>().notNull().default([]),
}).enableRLS();

/** People whose training chats must still be removed from the owner's store. Holds a code, never an account. */
export const forgetQueue = esg.table("forget_queue", {
  person: text("person").primaryKey(),
  createdAt: createdAt(),
}).enableRLS();

export const resetTokens = esg.table("reset_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  purpose: text("purpose").$type<"reset" | "confirm">().notNull().default("reset"),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}).enableRLS();

/** Fixed-window counters for sign-in attempts, posting and AI use. */
export const counters = esg.table("counters", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}).enableRLS();

export const files = esg.table("files", {
  id: id(),
  ownerId: uuid("owner_id").references(() => users.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  mime: text("mime").notNull(),
  size: integer("size").notNull(),
  complete: boolean("complete").notNull().default(false),
  createdAt: createdAt(),
}).enableRLS();

export const fileChunks = esg.table("file_chunks", {
  fileId: uuid("file_id").notNull().references(() => files.id, { onDelete: "cascade" }),
  idx: integer("idx").notNull(),
  data: bytea("data").notNull(),
}, (t) => [primaryKey({ columns: [t.fileId, t.idx] })]).enableRLS();

export const materials = esg.table("materials", {
  id: id(),
  title: text("title").notNull(),
  kind: text("kind").notNull(),
  subject: text("subject").notNull(),
  track: text("track").notNull(),
  year: integer("year"),
  description: text("description").notNull().default(""),
  fileId: uuid("file_id").references(() => files.id, { onDelete: "set null" }),
  linkUrl: text("link_url"),
  uploaderId: uuid("uploader_id").references(() => users.id, { onDelete: "set null" }),
  status: text("status").$type<"pending" | "approved" | "rejected">().notNull().default("pending"),
  opens: integer("opens").notNull().default(0),
  aiSummary: text("ai_summary"),
  createdAt: createdAt(),
}, (t) => [index("materials_status_idx").on(t.status, t.createdAt)]).enableRLS();

export const quizzes = esg.table("quizzes", {
  id: id(),
  slug: text("slug").unique(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  track: text("track").notNull().default("all"),
  source: text("source").$type<"esg" | "ai">().notNull(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "cascade" }),
  materialId: uuid("material_id").references(() => materials.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("quizzes_owner_idx").on(t.createdBy)]).enableRLS();

export const questions = esg.table("questions", {
  id: id(),
  quizId: uuid("quiz_id").notNull().references(() => quizzes.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  topic: text("topic").notNull().default(""),
  body: text("body").notNull(),
  options: jsonb("options").$type<string[]>().notNull(),
  answer: integer("answer").notNull(),
  explanation: text("explanation").notNull(),
}, (t) => [uniqueIndex("questions_quiz_position_idx").on(t.quizId, t.position)]).enableRLS();

export const attempts = esg.table("attempts", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  kind: text("kind").$type<"practice" | "exam" | "daily" | "mistakes">().notNull(),
  questionIds: jsonb("question_ids").$type<string[]>().notNull(),
  answers: jsonb("answers").$type<(number | null)[]>().notNull(),
  minutes: integer("minutes"),
  score: integer("score"),
  day: date("day").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (t) => [
  index("attempts_user_idx").on(t.userId, t.startedAt),
  uniqueIndex("attempts_one_daily_idx").on(t.userId, t.day).where(sql`kind = 'daily'`),
]).enableRLS();

export const questionStats = esg.table("question_stats", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: uuid("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  seen: integer("seen").notNull().default(0),
  correct: integer("correct").notNull().default(0),
  lastCorrect: boolean("last_correct").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.questionId] })]).enableRLS();

export const decks = esg.table("decks", {
  id: id(),
  ownerId: uuid("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  shared: boolean("shared").notNull().default(false),
  /** Others see a shared deck once it is approved, unless it was hidden after that. */
  approved: boolean("approved").notNull().default(false),
  hidden: boolean("hidden").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [index("decks_owner_idx").on(t.ownerId)]).enableRLS();

export const cards = esg.table("cards", {
  id: id(),
  deckId: uuid("deck_id").notNull().references(() => decks.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  front: text("front").notNull(),
  back: text("back").notNull(),
}, (t) => [index("cards_deck_idx").on(t.deckId)]).enableRLS();

export const cardReviews = esg.table("card_reviews", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  cardId: uuid("card_id").notNull().references(() => cards.id, { onDelete: "cascade" }),
  box: integer("box").notNull(),
  dueOn: date("due_on").notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.cardId] })]).enableRLS();

export const posts = esg.table("posts", {
  id: id(),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  kind: text("kind").$type<"question" | "discussion" | "suggestion">().notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  subject: text("subject").notNull(),
  votes: integer("votes").notNull().default(0),
  replyCount: integer("reply_count").notNull().default(0),
  acceptedReplyId: uuid("accepted_reply_id"),
  hidden: boolean("hidden").notNull().default(false),
  /** A new member's first posts wait here for a moderator. */
  held: boolean("held").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [index("posts_created_idx").on(t.createdAt)]).enableRLS();

export const replies = esg.table("replies", {
  id: id(),
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").references(() => users.id, { onDelete: "set null" }),
  isAi: boolean("is_ai").notNull().default(false),
  body: text("body").notNull(),
  votes: integer("votes").notNull().default(0),
  hidden: boolean("hidden").notNull().default(false),
  held: boolean("held").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [
  index("replies_post_idx").on(t.postId),
  uniqueIndex("replies_one_ai_idx").on(t.postId).where(sql`is_ai`),
]).enableRLS();

export const votes = esg.table("votes", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  targetId: uuid("target_id").notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.targetId] })]).enableRLS();

export const chats = esg.table("chats", {
  id: id(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  createdAt: createdAt(),
}, (t) => [index("chats_user_idx").on(t.userId, t.createdAt)]).enableRLS();

export const chatMessages = esg.table("chat_messages", {
  id: id(),
  chatId: uuid("chat_id").notNull().references(() => chats.id, { onDelete: "cascade" }),
  role: text("role").$type<"user" | "assistant">().notNull(),
  body: text("body").notNull(),
  imageId: uuid("image_id").references(() => files.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [index("chat_messages_chat_idx").on(t.chatId, t.createdAt)]).enableRLS();

export const plans = esg.table("plans", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  data: jsonb("data").$type<PlanData>().notNull(),
  done: jsonb("done").$type<string[]>().notNull().default([]),
  createdAt: createdAt(),
}).enableRLS();

/** One row per reward. The key stops the same thing from being rewarded twice. */
export const xpEvents = esg.table("xp_events", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  amount: integer("amount").notNull(),
  day: date("day").notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.key] }), index("xp_day_idx").on(t.day)]).enableRLS();

export const badges = esg.table("badges", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  earnedAt: timestamp("earned_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.key] })]).enableRLS();

export const reports = esg.table("reports", {
  id: id(),
  reporterId: uuid("reporter_id").references(() => users.id, { onDelete: "set null" }),
  targetType: text("target_type").$type<"post" | "reply" | "material" | "deck">().notNull(),
  targetId: uuid("target_id").notNull(),
  reason: text("reason").notNull(),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("reports_one_each_idx").on(t.reporterId, t.targetId)]).enableRLS();

/** One row per phone or browser that asked for reminders. */
export const pushDevices = esg.table("push_devices", {
  endpoint: text("endpoint").primaryKey(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: createdAt(),
}, (t) => [index("push_devices_user_idx").on(t.userId)]).enableRLS();

/** Values the site makes for itself, such as the keys that sign reminders. */
export const settings = esg.table("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
}).enableRLS();

export type User = typeof users.$inferSelect;
export type Question = typeof questions.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;

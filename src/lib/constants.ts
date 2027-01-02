export const SITE = {
  name: "The Exploits Study Group",
  short: "ESG",
  motto: "Together Everyone Achieves More",
  whatsapp: "https://chat.whatsapp.com/Bpd8sKwcRhQGZRwJN0lY5N",
};

/** Who answers for the site. The law expects a name and an address here. Never fill in a guess. */
export const RUN_BY: string | null = null;
export const POLICIES_CHANGED = "2 January 2027";

export const TRACKS = {
  all: "All students",
  waec: "WAEC / NECO",
  jamb: "JAMB UTME",
  postutme: "Post-UTME",
  university: "University",
  professional: "Professional exams",
} as const;
export type Track = keyof typeof TRACKS;
export const STUDENT_TRACKS = (Object.keys(TRACKS) as Track[]).filter((t) => t !== "all");

/** ESG's own questions come at two levels. The profile decides which one a member gets. */
export const LEVELS = { school: "Secondary school", university: "University" } as const;
export type Level = keyof typeof LEVELS;
export const isUniversity = (track: string) => track === "university" || track === "professional";
export const levelOf = (track: string): Level => (isUniversity(track) ? "university" : "school");

export const SUBJECTS = [
  "Mathematics", "English Language", "Physics", "Chemistry", "Biology", "Economics",
  "Government", "Literature in English", "Geography", "Commerce", "Accounting",
  "Agricultural Science", "Computer Science", "Civic Education", "CRS / IRS", "Law",
  "Medicine and Nursing", "Engineering", "General Studies (GST)", "Study Skills", "Other",
];

export const MATERIAL_KINDS = {
  past_question: "Past questions",
  notes: "Notes",
  textbook: "Textbook",
  syllabus: "Syllabus",
  other: "Other",
} as const;
export type MaterialKind = keyof typeof MATERIAL_KINDS;

export const POST_KINDS = {
  question: "Question",
  discussion: "Discussion",
  suggestion: "Suggestion",
} as const;
export type PostKind = keyof typeof POST_KINDS;

/** Files are sent in pieces, because most hosts refuse a request above about 4 MB. */
export const CHUNK_BYTES = 3 * 1024 * 1024;
export const MAX_FILE_BYTES = 15 * 1024 * 1024;
export const FILE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export const BADGES: Record<string, { name: string; how: string }> = {
  first_quiz: { name: "First paper", how: "Finish your first practice set" },
  perfect: { name: "Full marks", how: "Get every question right in a set of 5 or more" },
  streak_7: { name: "Seven leaves", how: "Study 7 days in a row" },
  streak_30: { name: "Full laurel", how: "Study 30 days in a row" },
  helper: { name: "Good neighbour", how: "Have your reply chosen as the answer" },
  contributor: { name: "Contributor", how: "Have a material approved for the library" },
  recall_50: { name: "Sharp memory", how: "Review 50 flashcards" },
  century: { name: "Century", how: "Answer 100 different questions correctly" },
};

import type { MetadataRoute } from "next";
import { seedQuizzes } from "@/db/seed-content";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/daily", "/daily?l=university", "/questions", ...seedQuizzes.map((quiz) => `/questions/${quiz.slug}`), "/signup", "/rules", "/terms", "/privacy"].map((path) => ({ url: `${site}${path}` }));
}

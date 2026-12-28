import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SITE } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: `${SITE.name}: prepare for your exams together`, template: `%s | ${SITE.short}` },
  description: "Past questions, practice sets, a question board, flashcards and an AI tutor, shared by a community of students.",
  openGraph: { siteName: SITE.name, type: "website", images: ["/icon-512.png"] },
};
export const viewport: Viewport = { themeColor: "#10214a" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

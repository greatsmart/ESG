import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Splash } from "@/components/splash";
import { SITE } from "@/lib/constants";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: { default: `${SITE.name}: prepare for your exams together`, template: `%s | ${SITE.short}` },
  description: "Past questions, practice sets, a question board, flashcards and Navon the AI tutor, shared by a community of students.",
  openGraph: { siteName: SITE.name, type: "website", images: [{ url: "/og.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#ffc629" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Splash />
        {children}
      </body>
    </html>
  );
}

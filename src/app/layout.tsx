import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { StoreInitializer } from "@/components/StoreInitializer";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Word Unwind Daily - A Shutdown Ritual for Tired Eyes",
  description: "A 5-minute Shutdown Ritual experience that pairs a calm word-find micro-puzzle with reactive audio that subtly evolves as you find words—no timers, no streaks, no pressure.",
  keywords: ["word puzzle", "relaxation", "meditation", "mindfulness", "word search", "calm", "sleep"],
  openGraph: {
    title: "Word Unwind Daily",
    description: "A calm word-find micro-puzzle with reactive audio",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen`}>
        <StoreInitializer />
        <Header />
        <main className="pt-16 min-h-screen">
          {children}
        </main>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Takipsilim — Philippine Folklore Social Deduction",
  description:
    "A spooky-comedic Filipino mythology Mafia & Werewolf party game with Manananggal, Tiktik, Babaylan, Albularyo, Marites, and AI bots.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased twilight-bg text-slate-100 selection:bg-lantern-400/30 selection:text-lantern-300">
        {children}
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NSE F&O Options Scalper | Automated Robot Signal & Pre-Alert Terminal",
  description: "Real-time automated NSE Option Scalping terminal with instant CE/PE entry-exit triggers, pre-alert warning radar, and multi-timeframe 1m-15m accuracy.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Open+Sans:ital,wght@0,300..800;1,300..800&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}

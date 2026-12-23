import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Drawlel — Chalk Whiteboard Studio",
  description:
    "Original HiDPI chalk whiteboard presenter with animated 16:9 scenes, hidden Presenter Notes, live MCP agent drawing, and one-click desktop launch.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0c1118] text-[#f2f5f9] antialiased">
        {children}
      </body>
    </html>
  );
}

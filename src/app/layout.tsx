import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Drawlel — Chalk Whiteboard Studio",
  description:
    "Original HiDPI dark-chalkboard studio with diagonal hachure visuals, animated 16:9 scenes, hidden Presenter Notes, and live MCP agent drawing.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#050806] text-[#f4f7f5] antialiased">
        {children}
      </body>
    </html>
  );
}

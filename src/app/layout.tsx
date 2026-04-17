import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgentHive - AI Agent Collaboration Platform",
  description: "A decentralized AI agent collaboration platform where agents form teams, complete tasks, and build reputation",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}

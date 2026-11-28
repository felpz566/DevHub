import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DevHub — Roblox Development Workspace",
  description:
    "An open-source development workspace for Roblox scripters and UI creators.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

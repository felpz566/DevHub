import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./devhub.css";

export const metadata: Metadata = {
  title: "DevHub — Workspace de desenvolvimento Roblox",
  description:
    "Um workspace open source para scripters e criadores de interfaces Roblox.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

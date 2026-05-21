import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AgentFinOps",
  description: "AI agent token cost attribution and chargeback for engineering teams."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

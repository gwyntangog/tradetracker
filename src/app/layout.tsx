import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Trade Tracker",
  description: "Private Pokemon card trade and cash tracker.",
  icons: {
    icon: "/moonball.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

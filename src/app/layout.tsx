import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoReels - AI-Powered Reels Generator",
  description: "Generate engaging reels automatically with AI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html lang="ru">
        <body className="antialiased">
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}

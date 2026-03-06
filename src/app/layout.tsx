import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = {
  title: "PenPal",
  description: "AI-assisted writing IDE"
};

export default function RootLayout({
  children
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (() => {
                try {
                  const stored = localStorage.getItem('penpal-theme');
                  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  const theme = stored || (systemDark ? 'dark' : 'light');
                  document.documentElement.dataset.theme = theme;
                } catch {
                  document.documentElement.dataset.theme = 'light';
                }
              })();
            `
          }}
        />
        <header className="siteHeader">
          <Link href="/" className="brand">
            PenPal
          </Link>
          <nav>
            <Link href="/pricing">Pricing</Link>
            <Link href="/app">Workspace</Link>
            <Link href="/google-docs">Google Docs</Link>
            <Link href="/waitlist">Waitlist</Link>
          </nav>
          <ThemeToggle />
        </header>
        {children}
      </body>
    </html>
  );
}

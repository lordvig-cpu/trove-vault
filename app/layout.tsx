import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { UIPreferencesProvider } from '@/context/UIPreferencesContext';
import { CanvasZoomProvider } from '@/context/CanvasZoomContext';
import HelpWindowHost from '@/components/HelpWindowHost';
import { DEFAULT_THEME } from '@/types/theme';

/* ==========================================================================
   1. GLOBAL FONT OPTIMIZATIONS (Next.js Geist Typography)
   Injects font definition CSS variables onto the root document canvas.
   ========================================================================== */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/* ==========================================================================
   2. APPLICATION METADATA & SEO
   ========================================================================== */
export const metadata: Metadata = {
  title: "TroveVault",
  description: "Collect. Curate. Connect.",
};

/* ==========================================================================
   3. ROOT LAYOUT SHELL
   Supplies root HTML structures, initial default theme targeting, global font
   classes, and top-level preference context providers.
   ========================================================================== */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {/* Top-level provider orchestrating localStorage preferences, themes & docking */}
        <UIPreferencesProvider>
          <CanvasZoomProvider>
            {children}
            {/* Pinned help windows (click a `?`): outlive the flyout or panel that opened them. */}
            <HelpWindowHost />
          </CanvasZoomProvider>
        </UIPreferencesProvider>
      </body>
    </html>
  );
}

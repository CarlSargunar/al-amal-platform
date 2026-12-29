import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import OfflineNotice from "@/components/OfflineNotice";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Kept in the project, so neither the build nor the visitor needs Google's servers.
const arabic = localFont({
  variable: "--font-plex-arabic",
  src: [
    { path: "./fonts/plex-arabic-400.woff2", weight: "400" },
    { path: "./fonts/plex-arabic-600.woff2", weight: "600" },
  ],
  display: "swap",
  // Its stand-in would take the digits and Latin letters away from the next font.
  adjustFontFallback: false,
  declarations: [
    { prop: "unicode-range", value: "U+0600-06FF, U+0750-077F, U+08A0-08FF, U+200C-200E, U+FB50-FDFF, U+FE70-FEFC" },
  ],
});

const latin = localFont({
  variable: "--font-plex-latin",
  src: [
    { path: "./fonts/plex-latin-400.woff2", weight: "400" },
    { path: "./fonts/plex-latin-600.woff2", weight: "600" },
  ],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "منصة الأمل", template: "%s | منصة الأمل" },
  description: "نوصل من يحتاج طرفاً صناعياً بمؤسسة توفّره، ونتيح للمتبرعين دعم حملاتها.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${arabic.variable} ${latin.variable}`}>
      <body className="font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:bg-white focus:px-4 focus:py-3"
        >
          انتقل إلى المحتوى
        </a>
        <OfflineNotice />
        {children}
        <Toaster />
      </body>
    </html>
  );
}

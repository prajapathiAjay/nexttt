import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// next/font downloads the fonts at build time and serves them from this app:
// no request to Google from the browser and no layout shift while they load.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  // Makes relative URLs in metadata (like the OG image) absolute.
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "TaskFlow: plan, track and ship as a team",
    // Child pages set `title: "Dashboard"` and get "Dashboard · TaskFlow".
    template: "%s · TaskFlow",
  },
  description: "A small team task manager built to show how Next.js is used in a real project.",
  applicationName: "TaskFlow",
  openGraph: { type: "website", siteName: "TaskFlow" },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}

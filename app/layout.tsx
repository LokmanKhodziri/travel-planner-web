import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "maplibre-gl/dist/maplibre-gl.css";
import Navbar from "@/components/Navbar";
import MobileTabBar from "@/components/mobile-tab-bar";
import PwaProvider from "@/components/pwa-provider";
import VerifyEmailBanner from "@/components/verify-email-banner";
import { getSession } from "@/lib/auth";
import { Analytics } from "@vercel/analytics/next";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Musafir-Go",
  description:
    "Muslim-friendly travel planning — itineraries, prayer times, and Halal nearby",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Musafir-Go",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();

  return (
    <html lang='en' data-scroll-behavior='smooth' suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased ${
          session ? "pb-20 md:pb-0" : ""
        }`}
      >
        <Script
          id='theme-init'
          strategy='beforeInteractive'
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var s=localStorage.getItem('musafir-theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`,
          }}
        />
        <a
          href='#main-content'
          className='sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-blue-700 focus:shadow-lg'
        >
          Skip to content
        </a>
        <Navbar session={session} />
        {session && !session.emailVerified && session.hasPassword && (
          <VerifyEmailBanner email={session.email} />
        )}
        <div id='main-content'>{children}</div>
        {session && <MobileTabBar />}
        <PwaProvider />
        <Analytics />
      </body>
    </html>
  );
}

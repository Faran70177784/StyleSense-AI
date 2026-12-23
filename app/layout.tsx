import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { AuthSessionProvider } from "@/components/providers/SessionProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { MaintenanceBanner } from "@/components/ui/MaintenanceBanner";
import { NetworkStatusBanner } from "@/components/ui/NetworkStatusBanner";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#242521",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://stylesense-ai-redesign.vercel.app"),
  applicationName: "StyleSense AI",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "StyleSense AI",
  },
  title: {
    default: "StyleSense AI — Personal Hairstyle, Beard & Grooming Advisory",
    template: "%s | StyleSense AI",
  },
  description:
    "Discover hairstyles, beard styles, and grooming guidance shaped around your facial proportions, confirmed hair characteristics, and lifestyle. Your Face. Your Style. Your Confidence.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: "https://stylesense-ai-redesign.vercel.app/",
    siteName: "StyleSense AI",
    title: "StyleSense AI — Your Face. Your Style. Your Confidence.",
    description:
      "Privacy-first facial proportion analysis, transparent hairstyle & beard matching, browser hair-colour preview, and printable Barber Reference Cards.",
  },
  twitter: {
    card: "summary_large_image",
    title: "StyleSense AI — Personal Grooming & Styling Advisory",
    description:
      "Hairstyles, beard pairings, and Barber Reference Cards built around facial proportions and your daily routine.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${cormorant.variable} ${plusJakarta.variable}`}
    >
      <body className="min-h-screen bg-[#F7F5F0] text-[#20211F] antialiased transition-colors duration-200">
        <Script src="/theme-init.js" strategy="beforeInteractive" />
        <ThemeProvider>
          <AuthSessionProvider>
            <MaintenanceBanner />
            <NetworkStatusBanner />
            {children}
          </AuthSessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

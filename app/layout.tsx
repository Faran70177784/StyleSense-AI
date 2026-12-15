import type { Metadata } from "next";
import { AuthSessionProvider } from "@/components/providers/SessionProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "StyleSense AI — Your Face. Your Style. Your Confidence.",
  description:
    "AI-powered personal hairstyle, beard, and grooming recommendation platform with virtual try-on and Barber Reference Cards.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}

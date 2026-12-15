import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AppShell } from "@/components/layout/AppShell";

/**
 * Server-side Auth.js session verification for ALL protected pages
 * (/dashboard, /onboarding, /analyze, /tryon, /saved, /history, /settings, /admin).
 * Cryptographically verifies the signed/encrypted JWT session so fabricated cookies
 * can never bypass protected page access.
 */
export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return <AppShell>{children}</AppShell>;
}

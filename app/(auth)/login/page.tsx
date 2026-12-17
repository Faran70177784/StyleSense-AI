"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid email or password.");
        setLoading(false);
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("Unable to log in right now. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-sm sm:p-9">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#242521] text-[#B69A70]">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#77766F]">
            Client Consultation Portal
          </p>
          <h1 className="font-display text-2xl font-semibold text-[#20211F]">Welcome back</h1>
        </div>
      </div>

      <p className="mt-3 text-sm text-[#77766F]">
        Log in to access your saved styles, analysis history, and Barber Reference Cards.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="email" className="block text-xs font-semibold text-[#20211F]">
            Email Address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] placeholder:text-[#77766F]/60 focus:border-[#737A66] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-semibold text-[#20211F]">
            Password
          </label>
          <div className="relative mt-1.5">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] py-2.5 pl-3.5 pr-11 text-sm text-[#20211F] placeholder:text-[#77766F]/60 focus:border-[#737A66] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#77766F] transition-colors hover:bg-[#F7F5F0] hover:text-[#20211F]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#242521] px-5 py-3 text-sm font-semibold text-[#F7F5F0] transition-colors hover:bg-[#2F312B] disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {loading ? "Signing in..." : "Log In"}
        </button>
      </form>

      <div className="mt-6 flex items-center gap-2 rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/70 px-3.5 py-2.5 text-xs text-[#77766F]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
        <span>Portraits are analyzed privately in-browser unless you explicitly opt in to save.</span>
      </div>

      <p className="mt-5 text-center text-xs text-[#77766F]">
        New to StyleSense AI?{" "}
        <Link href="/register" className="font-semibold text-[#20211F] underline decoration-[#B69A70] underline-offset-4 hover:text-[#737A66]">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#20211F]">
      <PublicHeader />
      <main className="flex flex-1 flex-col justify-center px-4 py-12">
        <div className="mx-auto w-full max-w-md">
          <Link
            href="/"
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#77766F] transition-colors hover:text-[#20211F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
          <Suspense
            fallback={
              <div className="rounded-3xl border border-[#E7E3DA] bg-white p-8 text-center text-sm text-[#77766F]">
                Loading sign-in...
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

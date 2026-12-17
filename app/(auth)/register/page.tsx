"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import { PublicHeader } from "@/components/layout/PublicHeader";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [groomingCategory, setGroomingCategory] = useState<"men_hair_beard" | "women_hair">(
    "men_hair_beard"
  );
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const hasMinLength = password.length >= 8;
  const hasLetterAndNumber = /[A-Za-z]/.test(password) && /\d/.test(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, groomingCategory }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create account.");
        setLoading(false);
        return;
      }

      const signInRes = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (signInRes?.error) {
        router.push("/login");
        return;
      }

      router.push("/onboarding");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
      setLoading(false);
    }
  }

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

          <div className="rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-sm sm:p-9">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#242521] text-[#B69A70]">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#77766F]">
                  Personal Consultation Setup
                </p>
                <h1 className="font-display text-2xl font-semibold text-[#20211F]">
                  Create your account
                </h1>
              </div>
            </div>

            <p className="mt-3 text-sm text-[#77766F]">
              Save analyses, colour previews, and tailored Barber Reference Cards in one private workspace.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="name" className="block text-xs font-semibold text-[#20211F]">
                  Full Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Syed Faran Ali"
                  className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] placeholder:text-[#77766F]/60 focus:border-[#737A66] focus:bg-white focus:outline-none"
                />
              </div>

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
                  Password (min. 8 characters)
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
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
                <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
                  <span
                    className={`inline-flex items-center gap-1 ${
                      hasMinLength ? "font-medium text-[#737A66]" : "text-[#77766F]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />8+ characters
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      hasLetterAndNumber ? "font-medium text-[#737A66]" : "text-[#77766F]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Letters &amp; numbers recommended
                  </span>
                </div>
              </div>

              <fieldset>
                <legend className="block text-xs font-semibold text-[#20211F]">
                  Primary Grooming Category
                </legend>
                <div className="mt-1.5 grid grid-cols-2 gap-2.5">
                  {[
                    { value: "men_hair_beard", label: "Men's Hair & Beard" },
                    { value: "women_hair", label: "Women's Hairstyles" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setGroomingCategory(opt.value as "men_hair_beard" | "women_hair")
                      }
                      aria-pressed={groomingCategory === opt.value}
                      className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                        groomingCategory === opt.value
                          ? "border-[#242521] bg-[#242521] text-[#F7F5F0]"
                          : "border-[#E7E3DA] bg-[#FCFBF8] text-[#77766F] hover:border-[#B69A70] hover:text-[#20211F]"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </fieldset>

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
                {loading ? "Creating account..." : "Create Account"}
              </button>
            </form>

            <div className="mt-5 flex items-start gap-2 rounded-xl border border-[#E7E3DA] bg-[#F7F5F0]/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#77766F]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#737A66]" aria-hidden="true" />
              <span>
                By creating an account you agree to our{" "}
                <Link href="/privacy" className="underline hover:text-[#20211F]">
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link href="/terms" className="underline hover:text-[#20211F]">
                  Terms
                </Link>
                . Photo storage remains opt-in.
              </span>
            </div>

            <p className="mt-5 text-center text-xs text-[#77766F]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#20211F] underline decoration-[#B69A70] underline-offset-4 hover:text-[#737A66]"
              >
                Log In
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

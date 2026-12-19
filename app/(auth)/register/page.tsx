"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wand2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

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
    <div className="grid min-h-screen bg-[#F7F5F0] text-[#20211F] lg:grid-cols-12">
      {/* Left Luxury Editorial Brand Panel */}
      <aside className="flex flex-col justify-between bg-[#1A1B18] p-7 text-[#F7F5F0] sm:p-10 lg:col-span-5 lg:p-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#B69A70]/45 bg-[#262823] text-[#D7BE96]">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-xl font-semibold leading-none text-white">
                StyleSense AI
              </p>
              <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#D7BE96]">
                Personal Grooming Studio
              </p>
            </div>
          </Link>

          <div className="mt-10 lg:mt-16">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D7BE96]">
              Start Your Private Studio
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Discover the cut, beard &amp; tone engineered for your face.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#C9C5BC]">
              Create a free account to unlock face-shape geometry, 20-celebrity look matching,
              multi-turn AI Stylist consultations, and printable Barber Blueprints.
            </p>
          </div>

          <ul className="mt-8 space-y-4">
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B69A70]/35 bg-[#262823] text-[#D7BE96]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Ephemeral Photo Privacy</p>
                <p className="text-xs text-[#B8B4AA]">
                  Analyze locally in your browser; cloud storage stays off unless you opt in.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B69A70]/35 bg-[#262823] text-[#D7BE96]">
                <Wand2 className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">FLUX.2 Hair &amp; Beard Try-On</p>
                <p className="text-xs text-[#B8B4AA]">
                  Compare Look A vs. Look B or test 20 celebrity looks with identity preservation.
                </p>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#B69A70]/35 bg-[#262823] text-[#D7BE96]">
                <QrCode className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Instant QR Barber Cards</p>
                <p className="text-xs text-[#B8B4AA]">
                  Exact clipper guards, scissor specs, and a spoken script for your barber.
                </p>
              </div>
            </li>
          </ul>
        </div>

        <p className="mt-10 border-t border-white/10 pt-5 text-xs text-[#B8B4AA]">
          StyleSense AI · Created by <strong className="text-[#E5CFA9]">Syed Faran Ali</strong>
        </p>
      </aside>

      {/* Right Focused Registration Form */}
      <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
        <div className="mb-5 w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5F5E57] transition-colors hover:text-[#20211F]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Home
          </Link>
        </div>

        <div className="w-full max-w-md rounded-3xl border border-[#E7E3DA] bg-white p-6 shadow-sm sm:p-9">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5F5E57]">
                Personal Consultation Setup
              </p>
              <h1 className="font-display mt-0.5 text-3xl font-semibold text-[#20211F]">
                Create your account
              </h1>
            </div>
            <ThemeToggle className="h-9 w-9 shrink-0 px-0" />
          </div>

          <p className="mt-2.5 text-sm text-[#5F5E57]">
            Save analyses, FLUX.2 try-on previews, and tailored Barber Reference Cards in one
            private workspace.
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
                className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] placeholder:text-[#5F5E57]/70 focus:border-[#565C4B] focus:bg-white focus:outline-none"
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
                className="mt-1.5 w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-sm text-[#20211F] placeholder:text-[#5F5E57]/70 focus:border-[#565C4B] focus:bg-white focus:outline-none"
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
                  className="w-full rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] py-2.5 pl-3.5 pr-11 text-sm text-[#20211F] placeholder:text-[#5F5E57]/70 focus:border-[#565C4B] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#5F5E57] transition-colors hover:bg-[#F7F5F0] hover:text-[#20211F]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
                <span
                  className={`inline-flex items-center gap-1 ${
                    hasMinLength ? "font-medium text-[#565C4B]" : "text-[#5F5E57]"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />8+ characters
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    hasLetterAndNumber ? "font-medium text-[#565C4B]" : "text-[#5F5E57]"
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
                        : "border-[#E7E3DA] bg-[#FCFBF8] text-[#5F5E57] hover:border-[#B69A70] hover:text-[#20211F]"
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
                className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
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

          <div className="mt-6 flex items-center gap-2 rounded-xl border border-[#E7E3DA] bg-[#FCFBF8] px-3.5 py-2.5 text-xs text-[#5F5E57]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#565C4B]" aria-hidden="true" />
            <span>Zero model training on your photos. Delete your account anytime.</span>
          </div>

          <p className="mt-5 text-center text-xs text-[#5F5E57]">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#20211F] underline decoration-[#B69A70] underline-offset-4 hover:text-[#565C4B]"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}

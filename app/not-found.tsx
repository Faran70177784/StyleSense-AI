import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-xs font-bold tracking-wider uppercase text-teal-700">404</p>
        <h1 className="mt-2 text-xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-xs text-slate-600">
          The page or analysis record you requested does not exist or is not accessible.
        </p>
        <Link
          href="/"
          className="mt-5 inline-block rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Back to StyleSense AI
        </Link>
      </div>
    </div>
  );
}

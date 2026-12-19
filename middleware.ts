import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/onboarding",
  "/analyze",
  "/celebrities",
  "/tryon",
  "/saved",
  "/history",
  "/settings",
  "/admin",
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow static CC-licensed portrait assets under public/celebrities/*.jpg to load publicly (e.g. on Landing page)
  if (pathname.startsWith("/celebrities/") && /\.(jpg|jpeg|png|webp|svg)$/i.test(pathname)) {
    return NextResponse.next();
  }

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  // Auth.js v5 session cookie names (dev & production __Secure- prefix)
  const hasSessionCookie =
    req.cookies.has("authjs.session-token") ||
    req.cookies.has("__Secure-authjs.session-token");

  if (!hasSessionCookie) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/analyze/:path*",
    "/celebrities/:path*",
    "/tryon/:path*",
    "/saved/:path*",
    "/history/:path*",
    "/settings/:path*",
    "/admin/:path*",
  ],
};

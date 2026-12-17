import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/contact", "/privacy", "/terms", "/catalogue/"],
        disallow: ["/dashboard", "/onboarding", "/analyze", "/tryon", "/saved", "/history", "/settings", "/admin", "/api/"],
      },
    ],
    sitemap: "https://stylesenseai-eight.vercel.app/sitemap.xml",
  };
}

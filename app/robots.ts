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
    sitemap: "https://stylesense-ai-redesign.vercel.app/sitemap.xml",
  };
}

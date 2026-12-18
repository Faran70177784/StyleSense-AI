import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StyleSense AI — Personal Grooming Advisory",
    short_name: "StyleSense AI",
    description:
      "AI-assisted personal hairstyle, beard, and grooming consultation platform with Barber Reference Cards.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5F0",
    theme_color: "#242521",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "192x192",
        type: "image/svg+xml",
      },
      {
        src: "/icon.svg",
        sizes: "512x512",
        type: "image/svg+xml",
      },
    ],
  };
}

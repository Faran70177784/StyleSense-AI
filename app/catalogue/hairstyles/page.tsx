import type { Metadata } from "next";
import { CatalogueBrowser } from "@/components/catalogue/CatalogueBrowser";

export const metadata: Metadata = {
  title: "Hairstyle Catalogue",
  alternates: {
    canonical: "/catalogue/hairstyles",
  },
};

export default function HairstylesCataloguePage() {
  return <CatalogueBrowser mode="hairstyles" />;
}

import type { Metadata } from "next";
import { CatalogueBrowser } from "@/components/catalogue/CatalogueBrowser";

export const metadata: Metadata = {
  title: "Beard Style Catalogue",
  alternates: {
    canonical: "/catalogue/beards",
  },
};

export default function BeardsCataloguePage() {
  return <CatalogueBrowser mode="beards" />;
}

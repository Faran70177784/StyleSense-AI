import type { Metadata } from "next";
import { Suspense } from "react";
import { PakistanSalonsDirectory } from "@/components/salons/PakistanSalonsDirectory";

export const metadata: Metadata = {
  title: "Book a Salon in Pakistan",
  description:
    "Discover verified men's barbershops, women's hair studios, and online salon booking platforms across Lahore, Islamabad, Rawalpindi, Karachi, Faisalabad, and Multan.",
  alternates: {
    canonical: "/salons",
  },
};

export default function PakistanSalonsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F7F5F0] text-sm text-[#5F5E57]">
          Loading Pakistan Salon Directory...
        </div>
      }
    >
      <PakistanSalonsDirectory />
    </Suspense>
  );
}

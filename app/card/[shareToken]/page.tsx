import Link from "next/link";
import { notFound } from "next/navigation";
import { Scissors, ShieldCheck } from "lucide-react";
import { executePublicSharedCardLookup } from "@/lib/barber-share-service";
import { QrCodeSvg } from "@/components/ui/QrCodeSvg";
import { PrintSharedCardButton } from "@/components/ui/PrintSharedCardButton";

export const dynamic = "force-dynamic";

export default async function PublicSharedCardPage({
  params,
}: {
  params: Promise<{ shareToken: string }>;
}) {
  const { shareToken } = await params;
  const res = await executePublicSharedCardLookup(shareToken);
  if (res.status !== 200 || !("card" in res.body) || !res.body.card) {
    notFound();
  }

  const card = res.body.card;
  const canonicalUrl = `https://stylesense-ai-redesign.vercel.app/card/${shareToken}`;

  return (
    <div className="min-h-screen bg-[#F7F5F0] px-4 py-10 text-[#20211F]">
      <main className="mx-auto max-w-xl">
        <div className="print-barber-backdrop">
          <article className="print-barber-card overflow-hidden rounded-3xl border border-[#E7E3DA] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#242521] bg-[#242521] px-6 py-4 text-[#F7F5F0]">
              <div className="flex items-center gap-2.5">
                <Scissors className="h-4 w-4 text-[#B69A70]" aria-hidden="true" />
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B69A70]">
                    Shared Salon &amp; Barber Card
                  </span>
                  <span className="block text-[11px] text-[#F7F5F0]/80">
                    StyleSense AI · Read-Only Consultation Specs
                  </span>
                </div>
              </div>
              <PrintSharedCardButton />
            </div>

            <div className="space-y-5 p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.catalogueReferenceImageUrl}
                    alt={card.title}
                    className="h-20 w-20 shrink-0 rounded-2xl bg-[#F7F5F0] object-cover ring-1 ring-[#E7E3DA]"
                  />
                  <div>
                    <h1 className="font-display text-2xl font-semibold text-[#20211F]">
                      {card.title}
                    </h1>
                    <p className="mt-0.5 text-xs font-medium capitalize text-[#5F5E57]">
                      {card.hairstyleName}
                      {card.maintenanceLevel ? ` · ${card.maintenanceLevel} maintenance` : ""}
                    </p>
                    {(card.faceShapeEstimate || card.hairCharacteristics) && (
                      <p className="mt-1 text-[11px] capitalize text-[#5F5E57]">
                        {card.faceShapeEstimate ? `Profile: ${card.faceShapeEstimate}` : ""}
                        {card.faceShapeEstimate && card.hairCharacteristics ? " · " : ""}
                        {card.hairCharacteristics || ""}
                      </p>
                    )}
                  </div>
                </div>

                <div className="hidden shrink-0 sm:block">
                  <QrCodeSvg value={canonicalUrl} size={84} />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { label: "Top Style", value: card.topStyle },
                  { label: "Top Length / Guard", value: card.topLength },
                  { label: "Sides & Contour", value: card.sideStyle },
                  { label: "Fade / Taper", value: card.fadeType },
                  { label: "Back & Neckline", value: card.backStyle },
                  ...(card.beardDetails
                    ? [{ label: "Beard Alignment", value: card.beardDetails }]
                    : []),
                ].map((spec) => (
                  <div
                    key={spec.label}
                    className="rounded-2xl border border-[#E7E3DA] bg-[#FCFBF8] px-4 py-3"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                      {spec.label}
                    </p>
                    <p className="mt-1 text-xs font-medium leading-relaxed text-[#20211F]">
                      {spec.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#E7E3DA] bg-[#F7F5F0]/70 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                  Styling &amp; Finishing Instructions
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#20211F]">
                  {card.stylingInstructions}
                </p>
              </div>

              {card.barberNotes && (
                <div className="rounded-2xl border border-[#B69A70]/40 bg-[#B69A70]/10 p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#5F5E57]">
                    Client Chair Notes
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#20211F]">{card.barberNotes}</p>
                </div>
              )}

              <div className="print-hide flex flex-wrap items-center justify-between gap-2 border-t border-[#E7E3DA] pt-4 text-[11px] text-[#5F5E57]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#565C4B]" aria-hidden="true" />
                  Privacy-protected view — zero personal photos or email shared.
                </span>
                <Link href="/" className="font-semibold text-[#565C4B] underline underline-offset-4">
                  StyleSense AI
                </Link>
              </div>
            </div>
          </article>
        </div>
      </main>
    </div>
  );
}

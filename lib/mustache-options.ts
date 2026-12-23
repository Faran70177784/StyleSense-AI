export const MUSTACHE_STYLE_OPTIONS = [
  "Clean-Shaven",
  "Natural Chevron",
  "Tapered Pencil",
  "Blended Full",
  "Short Boxed Stubble",
  "Handlebar",
  "Anchor",
] as const;

export type MustacheStyleOption = (typeof MUSTACHE_STYLE_OPTIONS)[number];

const MUSTACHE_DETAIL_MAP: Record<string, string> = {
  "clean-shaven": "clean-shaven upper lip with razor-smooth finish",
  "natural chevron": "natural chevron mustache following the upper lip line with neat edge trim",
  "tapered pencil": "slim, precision-defined tapered pencil mustache right above the upper lip border",
  "blended full": "full, dense mustache seamlessly blended into the cheek and chin lines",
  "short boxed stubble": "3–4mm uniform short boxed stubble mustache matching the jaw shadow",
  handlebar: "structured handlebar mustache with slightly longer tapered outer tips",
  anchor: "defined anchor mustache paired cleanly above a pointed chin accent",
};

export function getMustachePromptDetail(mustacheStyle?: string | null): string {
  const key = (mustacheStyle || "").trim().toLowerCase();
  if (!key) return MUSTACHE_DETAIL_MAP["natural chevron"];
  return (
    MUSTACHE_DETAIL_MAP[key] ||
    `${mustacheStyle!.trim()} mustache shaped cleanly above the upper lip line`
  );
}

export function getRecommendedMustacheForBeard(beardName?: string | null): MustacheStyleOption {
  const lower = (beardName || "").toLowerCase();
  if (!lower || lower.includes("clean-shaven") || lower === "none") return "Clean-Shaven";
  if (lower.includes("stubble") || lower.includes("designer")) return "Short Boxed Stubble";
  if (lower.includes("full") || lower.includes("garibaldi") || lower.includes("ducktail")) {
    return "Blended Full";
  }
  if (lower.includes("anchor") || lower.includes("goatee") || lower.includes("van dyke")) {
    return "Anchor";
  }
  return "Natural Chevron";
}

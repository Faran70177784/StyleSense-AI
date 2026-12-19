"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/providers/ThemeProvider";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  className,
  showLabel = false,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  const { resolvedTheme, mounted, toggleTheme } = useTheme();
  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
      title={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border border-[#E7E3DA] bg-white px-2.5 py-2 text-xs font-medium text-[#20211F] transition hover:border-[#B69A70] hover:bg-[#FCFBF8]",
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[#D7BE96]" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[#565C4B]" aria-hidden="true" />
      )}
      {showLabel && <span>{isDark ? "Light Mode" : "Dark Mode"}</span>}
    </button>
  );
}

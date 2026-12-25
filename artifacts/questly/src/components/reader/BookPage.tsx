"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/** One sheet of paper: the rendered PDF page, a blank, or a loading state. */
export default function BookPage({ page, src, side }: { page: number; src?: string; side: "left" | "right" }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-white">
      {page > 0 && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={"Page " + page} draggable={false} decoding="async" className="h-full w-full select-none object-contain [image-rendering:high-quality]" />
      ) : page > 0 ? (
        <div className="flex h-full items-center justify-center text-[#a08a63]">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : null}
      <span
        className={cn(
          "pointer-events-none absolute inset-y-0 w-10",
          side === "left" ? "right-0 bg-gradient-to-l from-black/20 to-transparent" : "left-0 bg-gradient-to-r from-black/15 to-transparent"
        )}
      />
    </div>
  );
}

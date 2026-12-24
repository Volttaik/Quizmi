"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";

const HEADINGS = ["Issues", "Law and authorities", "Application", "Conclusion"];

/** A roomy, auto-growing writing space for long problem-question answers, with a distraction-free mode. */
export default function AnswerEditor({ value, onChange, disabled, footer }: { value: string; onChange: (v: string) => void; disabled?: boolean; footer: React.ReactNode }) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || focusMode) return;
    el.style.height = "auto";
    el.style.height = Math.max(el.scrollHeight, window.innerHeight * 0.6) + "px";
  }, [value, focusMode]);

  useEffect(() => {
    if (!focusMode) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFocusMode(false); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [focusMode]);

  const insertHeading = (heading: string) => {
    const el = ref.current;
    const at = el ? el.selectionStart : value.length;
    const before = value.slice(0, at);
    const prefix = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const text = prefix + heading + ":\n";
    onChange(before + text + value.slice(at));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + text.length, at + text.length); });
  };

  return (
    <div className={cn(focusMode && "fixed inset-0 z-[80] flex flex-col bg-background p-3 sm:p-6")}>
      <div className={cn("flex flex-col overflow-hidden rounded-[5px] border border-input bg-card focus-within:border-accent focus-within:shadow-[0_0_0_4px_hsl(var(--accent)/0.12)]", focusMode && "mx-auto w-full max-w-4xl flex-1")}>
        <div className="flex flex-wrap items-center gap-1.5 border-b border-border/70 bg-muted/40 px-3 py-2">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Add heading</span>
          {HEADINGS.map((h) => (
            <button key={h} type="button" disabled={disabled} onClick={() => insertHeading(h)} className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-semibold transition-colors hover:bg-accent-soft disabled:opacity-50">
              {h}
            </button>
          ))}
          <button type="button" onClick={() => setFocusMode((v) => !v)} className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground" aria-label={focusMode ? "Exit full screen" : "Write in full screen"}>
            {focusMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            {focusMode ? "Exit full screen" : "Full screen"}
          </button>
        </div>
        <textarea
          id="problem-answer"
          ref={ref}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          spellCheck
          placeholder={"Issues:\nWhether …\n\nLaw and authorities:\nUnder section … of the Constitution … In X v Y the court held …\n\nApplication:\nOn these facts …\n\nConclusion:\nI would advise …"}
          className={cn("w-full resize-none bg-transparent px-5 py-4 font-serif text-[16px] leading-[1.85] outline-none disabled:opacity-70 sm:px-7 sm:py-6", focusMode ? "flex-1" : "min-h-[60vh]")}
        />
      </div>
      <div className={cn("mt-3", focusMode && "mx-auto w-full max-w-4xl")}>{footer}</div>
    </div>
  );
}

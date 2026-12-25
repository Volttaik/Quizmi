"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, type PanInfo } from "framer-motion";
import { ArrowLeft, ChevronLeft, ChevronRight, Download, ExternalLink, Lock } from "lucide-react";

import BookPage from "./BookPage";
import { usePdfBook } from "./usePdfBook";

type Meta = { id: number; title: string; author: string; sourceName: string; sourceUrl: string; hasAccess: boolean; signedIn: boolean; course: { slug: string; title: string } };
type Flip = { dir: 1 | -1; from: number; to: number };

function useViewport() {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const update = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
  return size;
}

export default function BookReader({ id }: { id: string }) {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [metaError, setMetaError] = useState<string | null>(null);
  const book = usePdfBook("/api/textbooks/" + encodeURIComponent(id) + "/pdf");
  const view = useViewport();
  const wide = view.w >= 900;
  const [page, setPage] = useState(1);
  const [flip, setFlip] = useState<Flip | null>(null);
  const N = book.numPages;

  useEffect(() => {
    fetch("/api/textbooks/" + encodeURIComponent(id))
      .then(async (r) => {
        const p = await r.json().catch(() => null);
        if (!r.ok) throw new Error(p?.error ?? "Book not found");
        setMeta(p as Meta);
      })
      .catch((e: unknown) => setMetaError(e instanceof Error ? e.message : "Book not found"));
  }, [id]);

  // Restore and remember where the reader was.
  const storeKey = "quizmi-book-" + id;
  useEffect(() => {
    if (!N) return;
    const saved = Number(localStorage.getItem(storeKey));
    if (saved >= 1 && saved <= N) setPage(saved);
  }, [N, storeKey]);
  useEffect(() => {
    if (N) localStorage.setItem(storeKey, String(page));
  }, [page, N, storeKey]);

  // Units: a two-page spread on wide screens, a single page on phones.
  const unit = wide ? Math.floor(page / 2) : page;
  const minUnit = wide ? 0 : 1;
  const maxUnit = wide ? Math.floor(N / 2) : N;
  const leftOf = useCallback((u: number) => (wide && 2 * u >= 1 && 2 * u <= N ? 2 * u : 0), [wide, N]);
  const rightOf = useCallback((u: number) => (wide ? (2 * u + 1 <= N ? 2 * u + 1 : 0) : u), [wide, N]);
  const pageOfUnit = useCallback((u: number) => (wide ? Math.max(1, 2 * u) : u), [wide]);

  const pageH = useMemo(() => {
    if (!view.h) return 0;
    const maxW = wide ? (view.w - 120) / 2 : view.w - 24;
    return Math.floor(Math.max(200, Math.min(view.h - 150, maxW / book.ratio)));
  }, [view, wide, book.ratio]);
  const pageW = Math.floor(pageH * book.ratio);

  useEffect(() => {
    if (!N || !pageH) return;
    const target = flip ? flip.to : unit;
    for (const u of [target, target + 1, target - 1, target + 2]) {
      [leftOf(u), rightOf(u)].forEach((p) => p > 0 && book.ensure(p, pageH));
    }
  }, [N, pageH, unit, flip, leftOf, rightOf, book]);

  const go = useCallback(
    (dir: 1 | -1) => {
      if (flip || !N) return;
      const to = unit + dir;
      if (to < minUnit || to > maxUnit) return;
      setFlip({ dir, from: unit, to });
    },
    [flip, N, unit, minUnit, maxUnit]
  );
  const finishFlip = useCallback(() => {
    setFlip((f) => {
      if (f) setPage(pageOfUnit(f.to));
      return null;
    });
  }, [pageOfUnit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -40) go(1);
    else if (info.offset.x > 40) go(-1);
  };

  const error = metaError ?? book.error;
  const shownLeft = flip ? (flip.dir === 1 ? leftOf(flip.from) : leftOf(flip.to)) : leftOf(unit);
  const shownRight = flip ? (flip.dir === 1 ? rightOf(flip.to) : rightOf(flip.from)) : rightOf(unit);
  const label = !N ? "" : wide ? [leftOf(unit), rightOf(unit)].filter(Boolean).join("–") : String(page);

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[radial-gradient(ellipse_at_center,#4a3426_0%,#2a1d15_70%,#1c130d_100%)] text-[#f3e7cf]">
      <header className="flex items-center gap-3 px-4 py-3 sm:px-6">
        <Link
          href={meta ? "/courses/" + meta.course.slug + "/library" : "/courses"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          aria-label="Back to library"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-[15px] font-semibold sm:text-base">{meta?.title ?? "Opening book…"}</h1>
          {meta && <p className="truncate text-[11.5px] text-[#d9c7a3]/80">{meta.author ? meta.author + " · " : ""}{meta.course.title}</p>}
        </div>
        {meta?.hasAccess && (
          <a
            href={"/api/textbooks/" + encodeURIComponent(id) + "/pdf?download=1"}
            className="inline-flex shrink-0 items-center gap-1.5 border-2 border-[#f3e7cf]/60 bg-[#f3e7cf] px-3 py-1.5 text-[12.5px] font-bold text-[#2a1d15] shadow-[3px_3px_0_0_rgba(0,0,0,0.45)] hover:bg-white"
          >
            <Download className="h-4 w-4" /> <span className="hidden sm:inline">Download PDF</span><span className="sm:hidden">PDF</span>
          </a>
        )}
        {meta?.sourceUrl && (
          <a href={meta.sourceUrl} target="_blank" rel="noreferrer" className="hidden items-center gap-1 text-[11.5px] text-[#d9c7a3]/80 hover:text-white sm:inline-flex">
            Source: {meta.sourceName} <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </header>

      <main className="relative flex flex-1 items-center justify-center px-3">
        {meta && !meta.hasAccess ? (
          <div className="flex max-w-sm flex-col items-center gap-4 border-2 border-[#f3e7cf]/30 bg-black/30 p-6 text-center shadow-[6px_6px_0_0_rgba(0,0,0,0.4)]">
            <Lock className="h-8 w-8" />
            <p className="text-sm text-[#e9d9b8]">{meta.signedIn ? "This book comes with the course. Unlock the course to preview and download it." : "Sign in and unlock this course to preview and download this book."}</p>
            <Link href={"/courses/" + meta.course.slug} className="border-2 border-[#f3e7cf] bg-[#f3e7cf] px-4 py-2 text-sm font-bold text-[#2a1d15] shadow-[3px_3px_0_0_rgba(0,0,0,0.45)]">Unlock course</Link>
          </div>
        ) : error ? (
          <p className="max-w-sm text-center text-sm text-[#e9d9b8]">{error}</p>
        ) : !N || !pageH ? (
          <div className="flex flex-col items-center gap-3 text-[#e9d9b8]">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#e9d9b8]/30 border-t-[#e9d9b8]" />
            <p className="text-sm">Opening the book…</p>
          </div>
        ) : (
          <motion.div
            onPanEnd={onPanEnd}
            className="relative touch-pan-y select-none"
            style={{ width: wide ? pageW * 2 : pageW, height: pageH, perspective: 2400 }}
          >
            <div className="absolute -inset-2 rounded-[6px] bg-black/30 blur-xl" />
            {wide && (
              <div className="absolute top-0 left-0" style={{ width: pageW, height: pageH }}>
                {shownLeft > 0 || unit > 0 ? <BookPage page={shownLeft} src={book.get(shownLeft)} side="left" /> : null}
              </div>
            )}
            <div className="absolute top-0" style={{ left: wide ? pageW : 0, width: pageW, height: pageH }}>
              {shownRight > 0 ? <BookPage page={shownRight} src={book.get(shownRight)} side="right" /> : null}
            </div>
            {wide && <div className="pointer-events-none absolute inset-y-0 w-6 -translate-x-1/2 bg-gradient-to-r from-transparent via-black/25 to-transparent" style={{ left: pageW }} />}

            {flip && (
              <Leaf key={flip.from + ":" + flip.to} flip={flip} wide={wide} pageW={pageW} pageH={pageH} leftOf={leftOf} rightOf={rightOf} get={book.get} onDone={finishFlip} />
            )}

            <button type="button" aria-label="Previous page" onClick={() => go(-1)} className="absolute inset-y-0 left-0 w-1/4 cursor-w-resize" />
            <button type="button" aria-label="Next page" onClick={() => go(1)} className="absolute inset-y-0 right-0 w-1/4 cursor-e-resize" />
          </motion.div>
        )}
      </main>

      {N > 0 && (
        <footer className="flex items-center gap-3 px-4 pb-5 pt-3 sm:px-8">
          <button type="button" onClick={() => go(-1)} disabled={unit <= minUnit} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30" aria-label="Previous page">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={1}
            max={N}
            value={page}
            onChange={(e) => !flip && setPage(Number(e.target.value))}
            className="h-1 flex-1 cursor-pointer accent-[#d9b26f]"
            aria-label="Jump to page"
          />
          <span className="w-24 shrink-0 text-center text-[12px] tabular-nums text-[#e9d9b8]">{label} / {N}</span>
          <button type="button" onClick={() => go(1)} disabled={unit >= maxUnit} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30" aria-label="Next page">
            <ChevronRight className="h-4 w-4" />
          </button>
        </footer>
      )}
    </div>
  );
}

/** The sheet that turns, with the next page printed on its back. */
function Leaf(props: {
  flip: Flip;
  wide: boolean;
  pageW: number;
  pageH: number;
  leftOf: (u: number) => number;
  rightOf: (u: number) => number;
  get: (n: number) => string | undefined;
  onDone: () => void;
}) {
  const { flip, wide, pageW, pageH, leftOf, rightOf, get, onDone } = props;
  const forward = flip.dir === 1;
  // Phones: the old page lifts away (forward) or the new page lays down (back).
  const front = wide ? (forward ? rightOf(flip.from) : leftOf(flip.from)) : forward ? flip.from : flip.to;
  const back = wide ? (forward ? leftOf(flip.to) : rightOf(flip.to)) : 0;
  const onRight = !wide || forward;
  const from = wide ? 0 : forward ? 0 : -180;
  const to = wide ? (forward ? -180 : 180) : forward ? -180 : 0;

  return (
    <motion.div
      className="absolute top-0"
      style={{
        left: onRight ? (wide ? pageW : 0) : 0,
        width: pageW,
        height: pageH,
        transformOrigin: onRight ? "left center" : "right center",
        transformStyle: "preserve-3d",
        zIndex: 20,
      }}
      initial={{ rotateY: from }}
      animate={{ rotateY: to }}
      transition={{ duration: 0.75, ease: [0.645, 0.045, 0.355, 1] }}
      onAnimationComplete={onDone}
    >
      <div className="absolute inset-0 shadow-[0_0_30px_rgba(0,0,0,0.35)]" style={{ backfaceVisibility: "hidden" }}>
        <BookPage page={front} src={get(front)} side={onRight ? "right" : "left"} />
        <motion.span
          className="pointer-events-none absolute inset-0 bg-gradient-to-l from-black/30 to-transparent"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.8, 0] }}
          transition={{ duration: 0.75 }}
        />
      </div>
      {wide && (
        <div className="absolute inset-0" style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}>
          <BookPage page={back} src={get(back)} side={onRight ? "left" : "right"} />
        </div>
      )}
    </motion.div>
  );
}

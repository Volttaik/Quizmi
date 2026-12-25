"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen } from "lucide-react";
import { loadPdfjs, renderPageToUrl } from "./usePdfBook";

/* eslint-disable @typescript-eslint/no-explicit-any */
const covers = new Map<number, Promise<string | null>>();

function coverFor(id: number): Promise<string | null> {
  let p = covers.get(id);
  if (!p) {
    p = (async () => {
      try {
        const lib = await loadPdfjs();
        const doc = await lib.getDocument({ url: "/api/textbooks/" + id + "/pdf" }).promise;
        const page = await doc.getPage(1);
        const url = await renderPageToUrl(page, 420);
        doc.destroy();
        return url;
      } catch (e) {
        console.error(e);
        return null;
      }
    })();
    covers.set(id, p);
  }
  return p;
}

/**
 * The book's real cover — its first page — once it scrolls into view, with a
 * banner carrying the title and author. Falls back to a cloth cover.
 */
export default function BookCoverArt({ id, title, author, colors, coverUrl }: { id: number; title: string; author: string; colors: string[]; coverUrl?: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState<string | null>(coverUrl ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || coverUrl) return;
    let alive = true;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      coverFor(id).then((url) => {
        if (!alive) return;
        if (url) setSrc(url);
        else setFailed(true);
      });
    }, { rootMargin: "200px" });
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [id, coverUrl]);

  return (
    <div ref={ref} className="absolute inset-0" style={{ background: "linear-gradient(135deg, " + colors[0] + ", " + colors[1] + ")" }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={"Cover of " + title} className="absolute inset-0 h-full w-full bg-white object-cover object-top" />
      ) : !failed ? (
        <div className="skeleton absolute inset-0 opacity-40" />
      ) : (
        <BookOpen className="absolute left-6 top-5 h-5 w-5 text-[#f6ecd2] opacity-80" />
      )}
      <span className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/40 to-transparent" />
      <div
        className="absolute inset-x-0 bottom-0 border-t-2 border-black/20 px-3.5 pb-3 pt-2.5 text-[#fbf3dc] shadow-[0_-6px_18px_-6px_rgba(0,0,0,0.5)]"
        style={{ background: "linear-gradient(180deg, " + colors[1] + "f2, " + colors[0] + ")" }}
      >
        <h3 className="line-clamp-2 font-display text-[0.95rem] font-bold leading-snug">{title}</h3>
        {author && <p className="mt-1 truncate text-[10.5px] font-bold uppercase tracking-[0.08em] opacity-85">{author}</p>}
      </div>
    </div>
  );
}

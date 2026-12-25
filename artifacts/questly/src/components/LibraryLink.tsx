"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";

/** Shown under the study modes when a course has digital textbooks. */
export default function LibraryLink({ slug }: { slug: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetch("/api/courses/" + encodeURIComponent(slug) + "/textbooks", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((p: { total?: number } | null) => active && setCount(p?.total ?? 0))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [slug]);

  if (count === 0) return null;

  return (
    <Link
      href={"/courses/" + slug + "/library"}
      className="soft-card group mt-4 flex items-center gap-4 p-5 transition-transform duration-200 hover:-translate-y-0.5 sm:p-6"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] bg-[#6b3f1f] text-[#f6ecd2]">
        <BookOpen className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Library</p>
        <h3 className="font-sans text-base font-bold tracking-tight">Read the textbooks</h3>
        <p className="mt-0.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {count} digital {count === 1 ? "book" : "books"} in a page-turning reader.
        </p>
      </div>
      <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5" />
    </Link>
  );
}

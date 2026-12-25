"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, ExternalLink } from "lucide-react";

import ButtonLink from "@/components/ui/ButtonLink";
import { Reveal, Stagger, StaggerItem } from "@/components/Motion";

type Book = { id: number; title: string; author: string; description: string; sourceName: string; sourceUrl: string };
type Payload = { course: { slug: string; title: string; code: string | null }; total: number; books: Book[] };

const COVERS = [
  ["#5b2333", "#8a3b4f"],
  ["#1f3a5f", "#35608f"],
  ["#23463a", "#3c7562"],
  ["#5a3d1e", "#8c6234"],
  ["#3b2f5a", "#5d4c8a"],
  ["#4a4a2a", "#7a7a44"],
];

export default function LibraryPage() {
  const params = useParams() as { slug?: string };
  const slug = params?.slug ?? "";
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/courses/" + encodeURIComponent(slug) + "/textbooks", { cache: "no-store" })
      .then(async (r) => {
        const p = await r.json().catch(() => null);
        if (!r.ok) throw new Error(p?.error ?? "Could not load textbooks");
        return p as Payload;
      })
      .then((p) => active && setData(p))
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : "Could not load textbooks"));
    return () => {
      active = false;
    };
  }, [slug]);

  if (error) {
    return (
      <main className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">{error}</h1>
        <ButtonLink href={"/courses/" + slug} variant="outline" className="mt-6">Back to course</ButtonLink>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-24 pt-6 sm:px-6">
      <Link href={"/courses/" + slug} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to course
      </Link>
      <Reveal className="mt-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">Digital library</p>
        <h1 className="mt-1 font-display text-[1.8rem] font-semibold leading-tight text-foreground">{data ? data.course.title : "Loading…"}</h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
          Openly published textbooks and statutes for this course. Open one to read it page by page, with a real book feel.
        </p>
      </Reveal>

      {!data ? (
        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton aspect-[3/4] rounded-[6px]" />)}
        </div>
      ) : data.books.length === 0 ? (
        <p className="mt-10 text-sm text-muted-foreground">No textbooks have been added to this course yet.</p>
      ) : (
        <Stagger className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {data.books.map((book, i) => (
            <StaggerItem key={book.id}>
              <BookCover book={book} colors={COVERS[i % COVERS.length]} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </main>
  );
}

function BookCover({ book, colors }: { book: Book; colors: string[] }) {
  return (
    <div className="flex flex-col gap-2">
      <Link
        href={"/read/" + book.id}
        className="group relative block aspect-[3/4] overflow-hidden rounded-r-[8px] rounded-l-[3px] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:-translate-y-1 hover:rotate-[-1deg]"
        style={{ background: "linear-gradient(135deg, " + colors[0] + ", " + colors[1] + ")" }}
      >
        <span className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 to-transparent" />
        <span className="absolute inset-y-0 left-3 w-px bg-white/15" />
        <span className="absolute inset-x-4 top-4 h-px bg-[#e9d9a8]/60" />
        <span className="absolute inset-x-4 bottom-4 h-px bg-[#e9d9a8]/60" />
        <div className="absolute inset-0 flex flex-col justify-between p-5 pl-6 text-[#f6ecd2]">
          <BookOpen className="h-5 w-5 opacity-80" />
          <div>
            <h3 className="font-display text-[1.05rem] font-semibold leading-snug">{book.title}</h3>
            {book.author && <p className="mt-1.5 text-[11px] uppercase tracking-[0.08em] opacity-75">{book.author}</p>}
          </div>
        </div>
        <span className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/0 to-white/10 opacity-0 transition-opacity group-hover:opacity-100" />
      </Link>
      {book.description && <p className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">{book.description}</p>}
      {book.sourceName && (
        <a href={book.sourceUrl || "#"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground">
          {book.sourceName} <ExternalLink className="h-3 w-3" />
        </a>
      )}
    </div>
  );
}

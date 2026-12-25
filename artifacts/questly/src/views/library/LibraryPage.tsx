"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, BookOpen, Download, ExternalLink, Lock } from "lucide-react";
import BookCoverArt from "@/components/reader/BookCoverArt";

import ButtonLink from "@/components/ui/ButtonLink";
import { Reveal, Stagger, StaggerItem } from "@/components/Motion";

type Book = { id: number; title: string; author: string; description: string; sourceName: string; sourceUrl: string; coverImageUrl: string | null };
type Payload = { hasAccess: boolean; signedIn: boolean; course: { slug: string; title: string; code: string | null }; total: number; books: Book[] };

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
          Textbooks and statutes for this course. Preview any book page by page, or download the PDF to read in your own app.
        </p>
      </Reveal>

      {data && !data.hasAccess && (
        <div className="mt-6 flex flex-col gap-3 border-2 border-foreground/15 bg-card p-4 shadow-[4px_4px_0_0_hsl(var(--foreground)/0.12)] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <p className="text-sm font-semibold text-foreground">These books are locked. {data.signedIn ? "Unlock the course" : "Sign in and unlock the course"} to preview and download them.</p>
          </div>
          <ButtonLink href={"/courses/" + slug} className="shrink-0">Unlock course</ButtonLink>
        </div>
      )}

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
              <BookCover book={book} colors={COVERS[i % COVERS.length]} locked={!data.hasAccess} slug={slug} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </main>
  );
}

function BookCover({ book, colors, locked, slug }: { book: Book; colors: string[]; locked: boolean; slug: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Link
        href={locked ? "/courses/" + slug : "/read/" + book.id}
        className="group relative block aspect-[3/4] overflow-hidden rounded-r-[4px] rounded-l-[2px] border-2 border-black/30 shadow-[0_2px_0_rgba(0,0,0,0.25),6px_6px_0_-1px_rgba(0,0,0,0.18),0_16px_30px_-10px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:-translate-y-1"
        style={{ background: "linear-gradient(135deg, " + colors[0] + ", " + colors[1] + ")" }}
      >
        <BookCoverArt id={book.id} title={book.title} author={book.author} colors={colors} coverUrl={book.coverImageUrl} />
        {locked && (
          <span className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center border border-white/40 bg-black/60 text-white shadow-md">
            <Lock className="h-4 w-4" />
          </span>
        )}
      </Link>
      {!locked && (
        <div className="grid grid-cols-2 gap-1.5">
          <Link href={"/read/" + book.id} className="inline-flex items-center justify-center gap-1 border-2 border-foreground/20 bg-card px-2 py-1.5 text-[12px] font-bold text-foreground shadow-[2px_2px_0_0_hsl(var(--foreground)/0.15)] hover:bg-muted">
            <BookOpen className="h-3.5 w-3.5" /> Preview
          </Link>
          <a href={"/api/textbooks/" + book.id + "/pdf?download=1"} className="inline-flex items-center justify-center gap-1 border-2 border-primary bg-primary px-2 py-1.5 text-[12px] font-bold text-primary-foreground shadow-[2px_2px_0_0_hsl(var(--foreground)/0.25)] hover:opacity-90">
            <Download className="h-3.5 w-3.5" /> PDF
          </a>
        </div>
      )}
      {book.description && <p className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">{book.description}</p>}
      {book.sourceName && (book.sourceUrl ? (
        <a href={book.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground">
          {book.sourceName} <ExternalLink className="h-3 w-3" />
        </a>
      ) : <span className="text-[11px] font-semibold text-muted-foreground">{book.sourceName}</span>)}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, FileText, Lock, Printer, ScrollText } from "lucide-react";

import ButtonLink from "@/components/ui/ButtonLink";
import { Reveal, Stagger, StaggerItem } from "@/components/Motion";

type Paper = { id: number; title: string; institution: string; session: string; sourceName: string; sourceUrl: string };
type Payload = {
  course: { slug: string; title: string; code: string | null; hasAccess: boolean; signedIn: boolean };
  total: number;
  papers: Paper[];
};

/** Real university past question papers, to download or print and practise on paper. */
export default function ProblemsListPage() {
  const params = useParams() as { slug?: string };
  const slug = params?.slug ?? "";
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/courses/" + encodeURIComponent(slug) + "/problems", { cache: "no-store" })
      .then(async (r) => {
        const p = await r.json().catch(() => null);
        if (!r.ok) throw new Error(p?.error ?? "Could not load past questions");
        return p as Payload;
      })
      .then((p) => active && setData(p))
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : "Could not load past questions"));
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

  if (!data) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="skeleton h-44" />
        <div className="mt-6 space-y-3">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20" />)}
        </div>
      </main>
    );
  }

  const { course, papers, total } = data;
  const institutions = new Set(papers.map((p) => p.institution).filter(Boolean)).size;

  return (
    <main className="mx-auto max-w-4xl overflow-x-clip px-4 py-8 sm:px-6 sm:py-10">
      <Link href={"/courses/" + course.slug} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to course
      </Link>

      <Reveal className="soft-card mt-4 overflow-hidden bg-gradient-to-br from-accent-soft to-card p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[5px] bg-primary text-primary-foreground shadow-[var(--shadow-md)]">
            <ScrollText className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="eyebrow">{course.code ? course.code + " · " : ""}Past questions</p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{course.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Real examination papers set by Nigerian faculties of law. Download or print any paper and practise
              writing full answers under exam conditions — time yourself and answer on paper.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-card px-3 py-1 text-xs font-bold shadow-[var(--shadow-sm)]">{total} past papers</span>
              {institutions > 0 && <span className="rounded-full bg-card px-3 py-1 text-xs font-bold shadow-[var(--shadow-sm)]">{institutions} {institutions === 1 ? "university" : "universities"}</span>}
            </div>
          </div>
        </div>
      </Reveal>

      {!course.hasAccess && (
        <Reveal delay={0.05} className="soft-card mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {course.signedIn ? "Unlock this course to download and print its past questions." : "Sign in and unlock this course to download its past questions."}
            </p>
          </div>
          <ButtonLink href={course.signedIn ? "/courses/" + course.slug : "/sign-in?redirect_url=/courses/" + course.slug + "/problems"} className="shrink-0">
            {course.signedIn ? "Unlock course" : "Sign in"}
          </ButtonLink>
        </Reveal>
      )}

      {papers.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">No past questions have been added to this course yet.</p>
      ) : (
        <Stagger className="mt-5 space-y-3">
          {papers.map((paper) => (
            <StaggerItem key={paper.id}>
              <PaperRow paper={paper} hasAccess={course.hasAccess} />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </main>
  );
}

function PaperRow({ paper, hasAccess }: { paper: Paper; hasAccess: boolean }) {
  const href = "/api/papers/" + paper.id + "/pdf";
  return (
    <div className="soft-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] bg-accent-soft text-accent-soft-foreground">
        <FileText className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold leading-snug">{paper.title}</p>
        <p className="mt-0.5 text-xs font-semibold text-muted-foreground">
          {[paper.institution, paper.session].filter(Boolean).join(" · ")}
        </p>
        {paper.sourceName && (
          <a href={paper.sourceUrl || "#"} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground">
            Source: {paper.sourceName} <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      {hasAccess ? (
        <div className="flex shrink-0 gap-2">
          <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-bold shadow-[var(--shadow-sm)] transition-colors hover:bg-muted">
            <Printer className="h-4 w-4" /> Open &amp; print
          </a>
          <a href={href + "?download=1"} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-[var(--shadow-sm)] transition-opacity hover:opacity-90">
            <Download className="h-4 w-4" /> Download
          </a>
        </div>
      ) : (
        <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
      )}
    </div>
  );
}

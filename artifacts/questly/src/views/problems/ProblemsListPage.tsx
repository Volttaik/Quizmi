"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, ChevronRight, FileDown, FileText, Lock, Scale, X } from "lucide-react";

import ButtonLink from "@/components/ui/ButtonLink";
import { Reveal, Stagger, StaggerItem } from "@/components/Motion";
import { cn } from "@/lib/utils";

type ProblemItem = { id: number; title: string; marks: number; bestPercentage: number | null };
type Chapter = { number: number; title: string; problems: ProblemItem[] };
type Payload = {
  course: { slug: string; title: string; code: string | null; hasAccess: boolean; signedIn: boolean };
  total: number;
  chapters: Chapter[];
};

function scoreTone(pct: number) {
  if (pct >= 70) return "bg-success/10 text-success";
  if (pct >= 45) return "bg-accent-soft text-accent-soft-foreground";
  return "bg-destructive/10 text-destructive";
}

const MAX_PAPER = 4;

export default function ProblemsListPage() {
  const params = useParams() as { slug?: string };
  const slug = params?.slug ?? "";
  const [data, setData] = useState<Payload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const toggle = (id: number) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX_PAPER ? cur : [...cur, id]));

  useEffect(() => {
    let active = true;
    fetch("/api/courses/" + encodeURIComponent(slug) + "/problems", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.error ?? "Could not load problem questions");
        return payload as Payload;
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load problem questions");
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (error) {
    return (
      <main className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">{error}</h1>
        <ButtonLink href={"/courses/" + slug} variant="outline" className="mt-6">
          Back to course
        </ButtonLink>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="skeleton h-44" />
        <div className="mt-6 space-y-4">
          <div className="skeleton h-48" />
          <div className="skeleton h-48" />
        </div>
      </main>
    );
  }

  const { course, chapters, total } = data;

  return (
    <main className="mx-auto max-w-4xl overflow-x-clip px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={"/courses/" + course.slug}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to course
      </Link>

      <Reveal className="soft-card mt-4 overflow-hidden bg-gradient-to-br from-accent-soft to-card p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[5px] bg-primary text-primary-foreground shadow-[var(--shadow-card)]">
            <Scale className="h-6 w-6" />
          </span>
          <div className="min-w-0">
            <p className="eyebrow">{course.code ? course.code + " · " : ""}Problem questions</p>
            <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">{course.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Read each scenario and write a full answer. Every answer is marked out of 20 against the
              examiner&apos;s marking scheme: the issues (3), the law and authorities (7), application to the
              facts (7), your conclusion (2) and structure (1).
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-card px-3 py-1 text-xs font-semibold shadow-[var(--shadow-sm)]">
                {total} problem questions
              </span>
              <span className="rounded-full bg-card px-3 py-1 text-xs font-semibold shadow-[var(--shadow-sm)]">
                {chapters.length} chapters
              </span>
            </div>
          </div>
        </div>
      </Reveal>

      {!course.hasAccess && (
        <Reveal delay={0.05} className="soft-card mt-5 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {course.signedIn
                ? "Unlock this course to answer its problem questions and get them marked."
                : "Sign in and unlock this course to answer its problem questions."}
            </p>
          </div>
          <ButtonLink href={course.signedIn ? "/courses/" + course.slug : "/sign-in?redirect_url=/courses/" + course.slug + "/problems"} className="shrink-0">
            {course.signedIn ? "Unlock course" : "Sign in"}
          </ButtonLink>
        </Reveal>
      )}

      {course.hasAccess && (
        <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
          <FileDown className="h-4 w-4 shrink-0" />
          Tick up to {MAX_PAPER} questions to download them as a timed exam paper (PDF) you can write on paper.
        </p>
      )}

      <Stagger className="mt-4 space-y-5">
        {chapters.map((chapter) => (
          <StaggerItem key={chapter.number} className="soft-card overflow-hidden">
            <div className="border-b border-border/60 px-5 py-4 sm:px-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">
                Chapter {chapter.number}
              </p>
              <h2 className="mt-0.5 font-sans text-[15px] font-bold tracking-tight">{chapter.title}</h2>
            </div>
            <ul className="divide-y divide-border/60">
              {chapter.problems.map((problem) => {
                const inner = (
                  <>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] bg-accent-soft text-accent-soft-foreground">
                      <FileText className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{problem.title}</span>
                      <span className="block text-xs text-muted-foreground">{problem.marks} marks</span>
                    </span>
                    {problem.bestPercentage !== null && (
                      <span className={cn("shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold", scoreTone(problem.bestPercentage))}>
                        Best {problem.bestPercentage}%
                      </span>
                    )}
                    {course.hasAccess ? (
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
                    ) : (
                      <Lock className="h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                  </>
                );
                const isSelected = selected.includes(problem.id);
                return (
                  <li key={problem.id} className="flex items-stretch">
                    {course.hasAccess && (
                      <button
                        type="button"
                        onClick={() => toggle(problem.id)}
                        disabled={!isSelected && selected.length >= MAX_PAPER}
                        aria-label={(isSelected ? "Remove " : "Add ") + problem.title + " to exam paper"}
                        className="flex shrink-0 items-center pl-5 pr-1 disabled:opacity-40 sm:pl-6"
                      >
                        <span className={cn("flex h-5 w-5 items-center justify-center rounded-[4px] border-2 transition-colors", isSelected ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    )}
                    <div className="min-w-0 flex-1">
                    {course.hasAccess ? (
                      <Link
                        href={"/courses/" + course.slug + "/problems/" + problem.id}
                        className="group flex items-center gap-3 py-3.5 pl-3 pr-5 transition-colors hover:bg-accent-soft/50 sm:pr-6"
                      >
                        {inner}
                      </Link>
                    ) : (
                      <div className="flex items-center gap-3 px-5 py-3.5 opacity-70 sm:px-6">{inner}</div>
                    )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </StaggerItem>
        ))}
      </Stagger>

      {selected.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-h)+var(--safe-bottom)+0.75rem)] z-40 px-4 md:bottom-6">
          <div className="soft-card mx-auto flex max-w-xl items-center gap-3 p-3 pl-4 shadow-[var(--shadow-md)]">
            <span className="min-w-0 flex-1 text-sm font-semibold">
              {selected.length} of {MAX_PAPER} selected
            </span>
            <button type="button" onClick={() => setSelected([])} className="rounded-full p-2 text-muted-foreground hover:text-foreground" aria-label="Clear selection">
              <X className="h-4 w-4" />
            </button>
            <ButtonLink href={"/paper/" + course.slug + "?ids=" + selected.join(",")} className="shrink-0">
              <FileDown className="h-4 w-4" />
              Exam paper PDF
            </ButtonLink>
          </div>
        </div>
      )}
    </main>
  );
}

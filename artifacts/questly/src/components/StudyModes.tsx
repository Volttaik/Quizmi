"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, FileText, ListChecks, PenLine, Scale } from "lucide-react";
import { Reveal } from "@/components/Motion";
import { cn } from "@/lib/utils";
import LibraryLink from "@/components/LibraryLink";

/**
 * The two ways to study a course, kept apart: a multiple-choice quiz run by the
 * exam engine, and written problem questions marked against a marking scheme.
 */
export default function StudyModes({ slug, questionCount, quizHref }: { slug: string; questionCount: number; quizHref: string }) {
  const [problems, setProblems] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/courses/" + encodeURIComponent(slug) + "/problems", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((p: { total?: number } | null) => active && setProblems(p?.total ?? 0))
      .catch(() => active && setProblems(0));
    return () => {
      active = false;
    };
  }, [slug]);

  const hasProblems = (problems ?? 0) > 0;

  return (
    <Reveal className="mt-8">
      <h2 className="font-display text-[1.35rem] font-semibold text-foreground">Choose how to study</h2>
      <div className={cn("mt-4 grid gap-4", hasProblems && "sm:grid-cols-2")}>
        <ModeCard
          href={quizHref}
          icon={<ListChecks className="h-5 w-5" />}
          eyebrow="Mode 1"
          title="Take a quiz"
          body={`Timed multiple-choice from ${questionCount.toLocaleString()} questions. Pick a chapter, set the timer and get scored instantly.`}
          cta="Start quiz"
        />
        {problems === null ? (
          <div className="skeleton hidden h-[188px] sm:block" />
        ) : hasProblems ? (
          <ModeCard
            href={"/courses/" + slug + "/problems"}
            icon={<Scale className="h-5 w-5" />}
            eyebrow="Mode 2"
            title="Problem questions"
            body={`${problems} exam-style scenarios. Write your full answer and get marked out of 20 against the marking scheme, or print them as an exam paper.`}
            cta="Answer problems"
            accent
            extra={
              <span className="inline-flex items-center gap-3 text-[11px] font-semibold text-muted-foreground">
                <span className="inline-flex items-center gap-1"><PenLine className="h-3.5 w-3.5" />Written answers</span>
                <span className="inline-flex items-center gap-1"><FileText className="h-3.5 w-3.5" />PDF exam papers</span>
              </span>
            }
          />
        ) : null}
      </div>
      <LibraryLink slug={slug} />
    </Reveal>
  );
}

function ModeCard(props: { href: string; icon: React.ReactNode; eyebrow: string; title: string; body: string; cta: string; accent?: boolean; extra?: React.ReactNode }) {
  return (
    <Link
      href={props.href}
      className={cn(
        "soft-card group flex flex-col gap-3 p-5 transition-transform duration-200 hover:-translate-y-0.5 sm:p-6",
        props.accent && "bg-gradient-to-br from-accent-soft to-card"
      )}
    >
      <div className="flex items-center gap-3">
        <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px]", props.accent ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground")}>
          {props.icon}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted-foreground">{props.eyebrow}</p>
          <h3 className="font-sans text-base font-bold tracking-tight">{props.title}</h3>
        </div>
      </div>
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">{props.body}</p>
      {props.extra}
      <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
        {props.cta}
        <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

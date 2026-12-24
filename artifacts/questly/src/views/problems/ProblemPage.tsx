"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Check, ChevronDown, CircleDot, Loader2, RotateCcw, Send, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import ButtonLink from "@/components/ui/ButtonLink";
import { Reveal, ease, spring } from "@/components/Motion";
import { cn } from "@/lib/utils";

type Problem = {
  id: number;
  title: string;
  scenario: string;
  question: string;
  marks: number;
  chapterNumber: number;
  chapterTitle: string;
};
type PastAttempt = { id: number; score: number; totalMarks: number; percentage: number; createdAt: string };
type LoadPayload = { problem: Problem; course: { slug: string; title: string; code: string | null }; attempts: PastAttempt[] };
type GradedPoint = { point: string; authorities: string[]; marks: number; awarded: number };
type GradedSection = { key: string; label: string; marks: number; awarded: number; feedback: string; points: GradedPoint[] };
type GradeResult = { score: number; total: number; percentage: number; summary: string; sections: GradedSection[]; gradedBy: "ai" | "keyword" };
type Scheme = { sections: { key: string; label: string; marks: number; points: { point: string; marks: number; authorities?: string[] }[] }[] };
type GradeResponse = { result: GradeResult; modelAnswer: string; scheme: Scheme };

const MIN_WORDS = 30;

function tone(pct: number) {
  if (pct >= 70) return { ring: "hsl(var(--success))", text: "text-success", label: "Distinction" };
  if (pct >= 50) return { ring: "hsl(var(--accent))", text: "text-accent", label: "Credit" };
  if (pct >= 45) return { ring: "hsl(var(--warning))", text: "text-warning", label: "Pass" };
  return { ring: "hsl(var(--destructive))", text: "text-destructive", label: "Below pass" };
}

function ScoreRing({ score, total, percentage }: { score: number; total: number; percentage: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const t = tone(percentage);
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="hsl(var(--muted))" strokeWidth="10" />
        <motion.circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={t.ring}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - percentage / 100) }}
          transition={{ duration: 1.2, ease, delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...spring, delay: 0.5 }}
          className="text-3xl font-extrabold tracking-tight"
        >
          {score}
          <span className="text-base font-semibold text-muted-foreground">/{total}</span>
        </motion.span>
        <span className={cn("text-xs font-bold", t.text)}>{percentage}% · {t.label}</span>
      </div>
    </div>
  );
}

function PointRow({ point }: { point: GradedPoint }) {
  const full = point.awarded >= point.marks;
  const none = point.awarded <= 0;
  return (
    <li className="flex items-start gap-2.5 py-2">
      <span
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full",
          full ? "bg-success/15 text-success" : none ? "bg-destructive/10 text-destructive" : "bg-warning/15 text-warning"
        )}
      >
        {full ? <Check className="h-3 w-3" /> : none ? <X className="h-3 w-3" /> : <CircleDot className="h-3 w-3" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug">{point.point}</p>
        {point.authorities.length > 0 && (
          <p className="mt-0.5 text-xs text-muted-foreground">{point.authorities.join(" · ")}</p>
        )}
      </div>
      <span className="shrink-0 text-xs font-bold tabular-nums text-muted-foreground">
        {point.awarded}/{point.marks}
      </span>
    </li>
  );
}

function SectionCard({ section, index }: { section: GradedSection; index: number }) {
  const pct = section.marks ? Math.round((section.awarded / section.marks) * 100) : 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease, delay: 0.35 + index * 0.09 }}
      className="soft-card p-5"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-sans text-sm font-bold tracking-tight">{section.label}</h3>
        <span className="text-sm font-extrabold tabular-nums">
          {section.awarded}
          <span className="text-muted-foreground">/{section.marks}</span>
        </span>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-muted">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
          initial={{ width: 0 }}
          animate={{ width: pct + "%" }}
          transition={{ duration: 0.9, ease, delay: 0.5 + index * 0.09 }}
        />
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{section.feedback}</p>
      <ul className="mt-2 divide-y divide-border/50">
        {section.points.map((point, i) => (
          <PointRow key={i} point={point} />
        ))}
      </ul>
    </motion.div>
  );
}

function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="soft-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-bold"
        aria-expanded={open}
      >
        {title}
        <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/60 px-5 py-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ProblemPage() {
  const params = useParams() as { slug?: string; id?: string };
  const slug = params?.slug ?? "";
  const id = params?.id ?? "";
  const router = useRouter();
  const draftKey = "quizmi-problem-draft-" + id;

  const [data, setData] = useState<LoadPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [graded, setGraded] = useState<GradeResponse | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/problems/" + encodeURIComponent(id), { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (response.status === 401) {
          router.replace("/sign-in?redirect_url=" + encodeURIComponent("/courses/" + slug + "/problems/" + id));
          return null;
        }
        if (!response.ok) throw new Error(payload?.error ?? "Could not load this problem");
        return payload as LoadPayload;
      })
      .then((payload) => {
        if (active && payload) setData(payload);
      })
      .catch((err: unknown) => {
        if (active) setLoadError(err instanceof Error ? err.message : "Could not load this problem");
      });
    return () => {
      active = false;
    };
  }, [id, slug, router]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(draftKey);
      if (saved) setAnswer(saved);
    } catch {}
  }, [draftKey]);

  useEffect(() => {
    try {
      if (answer) window.localStorage.setItem(draftKey, answer);
    } catch {}
  }, [answer, draftKey]);

  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  const submit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch("/api/problems/" + encodeURIComponent(id) + "/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error ?? "We couldn't mark your answer just now.");
      setGraded(payload as GradeResponse);
      setData((current) =>
        current
          ? {
              ...current,
              attempts: [
                {
                  id: Date.now(),
                  score: Math.round((payload as GradeResponse).result.score),
                  totalMarks: (payload as GradeResponse).result.total,
                  percentage: (payload as GradeResponse).result.percentage,
                  createdAt: new Date().toISOString(),
                },
                ...current.attempts,
              ],
            }
          : current
      );
      try {
        window.localStorage.removeItem(draftKey);
      } catch {}
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "We couldn't mark your answer just now.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <main className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">{loadError}</h1>
        <ButtonLink href={"/courses/" + slug} variant="outline" className="mt-6">
          Back to course
        </ButtonLink>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="skeleton h-56" />
        <div className="skeleton mt-6 h-72" />
      </main>
    );
  }

  const { problem, course, attempts } = data;

  return (
    <main className="mx-auto max-w-3xl overflow-x-clip px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href={"/courses/" + course.slug + "/problems"}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All problem questions
      </Link>

      <Reveal className="soft-card mt-4 p-6 sm:p-8">
        <p className="eyebrow">
          {course.code ? course.code + " · " : ""}Chapter {problem.chapterNumber} · {problem.marks} marks
        </p>
        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">{problem.title}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{problem.chapterTitle}</p>
        <div className="mt-5 rounded-[5px] border-l-4 border-accent bg-accent-soft/60 px-4 py-4">
          <p className="whitespace-pre-line text-[15px] leading-relaxed">{problem.scenario}</p>
        </div>
        <p className="mt-5 text-[15px] font-bold">{problem.question}</p>
      </Reveal>

      <Reveal delay={0.08} className="soft-card mt-5 p-5 sm:p-6">
        <label htmlFor="problem-answer" className="text-sm font-bold">
          Your answer
        </label>
        <p className="mt-1 text-xs text-muted-foreground">
          Identify the issues, state the law with authorities, apply it to the facts and conclude. Your
          draft is saved on this device as you type.
        </p>
        <textarea
          id="problem-answer"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={submitting}
          rows={14}
          placeholder="Issue: … Rule: … Application: … Conclusion: …"
          className="mt-3 w-full resize-y rounded-[5px] border border-input bg-background/60 px-4 py-3 text-[15px] leading-relaxed outline-none transition-shadow focus:border-accent focus:shadow-[0_0_0_4px_hsl(var(--accent)/0.12)] disabled:opacity-70"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className={cn("text-xs font-semibold", wordCount < MIN_WORDS ? "text-muted-foreground" : "text-success")}>
            {wordCount} words{wordCount < MIN_WORDS ? " · at least " + MIN_WORDS + " to submit" : ""}
          </span>
          <Button onClick={submit} disabled={submitting || wordCount < MIN_WORDS}>
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {submitting ? "Marking your answer…" : graded ? "Submit again" : "Submit for marking"}
          </Button>
        </div>
        {submitError && (
          <p role="alert" className="mt-3 rounded-[5px] bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {submitError}
          </p>
        )}
      </Reveal>

      <div ref={resultRef} className="scroll-mt-20">
        <AnimatePresence mode="wait">
          {graded && (
            <motion.section
              key={graded.result.score + "-" + graded.result.percentage + "-" + attempts.length}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease }}
              className="mt-8 space-y-5"
            >
              <div className="soft-card flex flex-col items-center gap-5 p-6 text-center sm:flex-row sm:text-left">
                <ScoreRing score={graded.result.score} total={graded.result.total} percentage={graded.result.percentage} />
                <div className="min-w-0">
                  <p className="eyebrow">Your mark</p>
                  <p className="mt-1 text-[15px] leading-relaxed">{graded.result.summary}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    {graded.result.gradedBy === "ai"
                      ? "Marked by AI against the official marking scheme."
                      : "Marked by matching your answer to each point of the marking scheme."}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => document.getElementById("problem-answer")?.focus()}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Improve and resubmit
                  </Button>
                </div>
              </div>

              {graded.result.sections.map((section, index) => (
                <SectionCard key={section.key} section={section} index={index} />
              ))}

              {graded.modelAnswer && (
                <Collapsible title="Model answer">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{graded.modelAnswer}</p>
                </Collapsible>
              )}

              <Collapsible title="Full marking scheme">
                <div className="space-y-4">
                  {graded.scheme.sections.map((section) => (
                    <div key={section.key}>
                      <p className="text-sm font-bold">
                        {section.label} <span className="text-muted-foreground">({section.marks})</span>
                      </p>
                      <ul className="mt-1.5 space-y-1.5">
                        {section.points.map((point, i) => (
                          <li key={i} className="text-sm text-muted-foreground">
                            {point.point}{" "}
                            <span className="font-semibold text-foreground">[{point.marks}]</span>
                            {point.authorities && point.authorities.length > 0 && (
                              <span className="block text-xs">{point.authorities.join(" · ")}</span>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </Collapsible>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {attempts.length > 0 && (
        <Reveal className="soft-card mt-8 p-5">
          <h2 className="font-sans text-sm font-bold">Your previous attempts</h2>
          <ul className="mt-3 divide-y divide-border/60">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="flex items-center justify-between py-2.5 text-sm">
                <span className="text-muted-foreground">{new Date(attempt.createdAt).toLocaleString()}</span>
                <span className={cn("font-bold", tone(attempt.percentage).text)}>
                  {attempt.score}/{attempt.totalMarks} · {attempt.percentage}%
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      )}
    </main>
  );
}

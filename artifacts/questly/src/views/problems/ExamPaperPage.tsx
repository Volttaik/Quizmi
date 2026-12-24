"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ArrowLeft, Download, PenLine } from "lucide-react";

type Problem = { id: number; title: string; scenario: string; question: string; marks: number };
type Payload = { problem: Problem; course: { slug: string; title: string; code: string | null } };

const MINUTES_PER_QUESTION = 45;

function duration(count: number) {
  const mins = count * MINUTES_PER_QUESTION;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? h + (h === 1 ? " hour" : " hours") : "", m ? m + " minutes" : ""].filter(Boolean).join(" ");
}

/** A printable exam paper of up to four problem questions; "Download PDF" uses the browser's Save as PDF. */
export default function ExamPaperPage() {
  const { slug = "" } = useParams() as { slug?: string };
  const search = useSearchParams();
  const ids = (search.get("ids") ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 4);
  const [items, setItems] = useState<Payload[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ids.length) { setError("Pick between one and four problem questions to build a paper."); return; }
    Promise.all(
      ids.map((id) =>
        fetch("/api/problems/" + id, { cache: "no-store" }).then(async (r) => {
          const p = await r.json().catch(() => null);
          if (!r.ok) throw new Error(p?.error ?? "Could not load the paper");
          return p as Payload;
        })
      )
    ).then(setItems, (e: unknown) => setError(e instanceof Error ? e.message : "Could not load the paper"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  if (error) {
    return (
      <main className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-xl font-semibold">{error}</h1>
        <Link href={"/courses/" + slug + "/problems"} className="mt-6 inline-block text-sm font-semibold underline">Back to problem questions</Link>
      </main>
    );
  }
  if (!items) return <main className="mx-auto max-w-3xl px-4 py-10"><div className="skeleton h-[80vh]" /></main>;

  const course = items[0].course;
  const totalMarks = items.reduce((s, i) => s + i.problem.marks, 0);
  const required = items.length;

  return (
    <div className="min-h-dvh bg-muted/40 pb-16 print:bg-white print:pb-0">
      <style>{`@page { size: A4; margin: 18mm 16mm; } @media print { .no-print { display: none !important; } .paper { box-shadow: none !important; border: 0 !important; margin: 0 !important; max-width: none !important; padding: 0 !important; } .q-block { break-inside: avoid-page; } .q-block + .q-block { break-before: auto; } body { background: #fff !important; } }`}</style>

      <div className="no-print sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link href={"/courses/" + course.slug + "/problems"} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <button onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
            <Download className="h-4 w-4" /> Download PDF
          </button>
        </div>
        <p className="mx-auto max-w-3xl px-4 pb-2 text-xs text-muted-foreground">In the print window, choose <b>Save as PDF</b> as the destination.</p>
      </div>

      <article className="paper mx-auto mt-6 max-w-3xl border border-border bg-white px-8 py-10 font-serif text-[15px] leading-[1.75] text-black shadow-[var(--shadow-md)] sm:px-14">
        <header className="border-b-2 border-black pb-4 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.25em]">Quizmi Practice Examinations</p>
          <p className="mt-1 text-sm uppercase tracking-[0.12em]">Faculty of Law · LL.B Degree Examination</p>
          <h1 className="mt-4 text-xl font-bold uppercase">{course.code ? course.code + ": " : ""}{course.title.replace(/^[A-Z]{2,4}\s?\d{3}\s?[–-]\s?/, "")}</h1>
          <div className="mt-4 flex flex-wrap justify-center gap-x-8 gap-y-1 text-sm">
            <span><b>Time allowed:</b> {duration(required)}</span>
            <span><b>Total marks:</b> {totalMarks}</span>
            <span><b>Questions:</b> {required}</span>
          </div>
        </header>

        <section className="mt-5 grid grid-cols-2 gap-6 text-sm">
          <p>Candidate name: ______________________</p>
          <p>Matric / Exam No.: ____________________</p>
        </section>

        <section className="mt-6 border border-black px-5 py-4 text-sm">
          <p className="font-bold uppercase tracking-wide">Instructions to candidates</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>Answer <b>ALL</b> {required} question{required > 1 ? "s" : ""}. Each question carries {items[0].problem.marks} marks.</li>
            <li>Do not turn over this page until you are told to begin. Time allowed: {duration(required)}.</li>
            <li>Identify the issues, state the relevant law with authorities (statutes and decided cases), apply it to the facts and reach a reasoned conclusion.</li>
            <li>Credit is given for clarity, logical structure and correct citation of authorities.</li>
            <li>Start each question on a fresh page and write the question number clearly.</li>
          </ol>
        </section>

        {items.map(({ problem }, i) => (
          <section key={problem.id} className="q-block mt-8">
            <div className="flex items-baseline justify-between gap-4 border-b border-black/40 pb-1">
              <h2 className="text-base font-bold uppercase">Question {i + 1}</h2>
              <span className="text-sm font-bold">[{problem.marks} marks]</span>
            </div>
            <p className="mt-3 whitespace-pre-line text-justify">{problem.scenario}</p>
            <p className="mt-3 font-bold">{problem.question}</p>
            <p className="no-print mt-3">
              <Link href={"/courses/" + course.slug + "/problems/" + problem.id} className="inline-flex items-center gap-1 font-sans text-xs font-semibold text-blue-700 underline">
                <PenLine className="h-3.5 w-3.5" /> Answer this question online and get it marked
              </Link>
            </p>
          </section>
        ))}

        <footer className="mt-12 border-t border-black/40 pt-3 text-center text-xs uppercase tracking-[0.2em]">End of question paper</footer>
      </article>
    </div>
  );
}

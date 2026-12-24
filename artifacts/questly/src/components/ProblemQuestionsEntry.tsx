"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Scale } from "lucide-react";
import ButtonLink from "@/components/ui/ButtonLink";
import { Reveal } from "@/components/Motion";

/** Course-page card linking to the course's problem questions; hidden when there are none. */
export default function ProblemQuestionsEntry({ slug }: { slug: string }) {
  const [total, setTotal] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/courses/" + encodeURIComponent(slug) + "/problems", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload: { total?: number } | null) => {
        if (active) setTotal(payload?.total ?? 0);
      })
      .catch(() => {
        if (active) setTotal(0);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (!total) return null;

  return (
    <Reveal className="soft-card mt-10 flex flex-col gap-4 bg-gradient-to-br from-accent-soft to-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[5px] bg-primary text-primary-foreground">
          <Scale className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="font-sans text-base font-bold tracking-tight">Problem questions</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {total} scenario questions, each marked out of 20 against the examiner&apos;s marking scheme.
          </p>
        </div>
      </div>
      <ButtonLink href={"/courses/" + slug + "/problems"} className="shrink-0">
        Practise problems
        <ArrowRight className="h-4 w-4" />
      </ButtonLink>
    </Reveal>
  );
}

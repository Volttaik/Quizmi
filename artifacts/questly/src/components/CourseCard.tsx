"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, CheckCircle2, Clock, ListChecks, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import ShareCourseButton from "@/components/ShareCourseButton";
import { spring } from "@/components/Motion";
import { cn } from "@/lib/utils";
import type { CourseSummary } from "@/lib/types";

/** Coverless courses fall back to Quizmi's violet range, never another brand's. */
const FALLBACK_GRADIENTS = [
  "linear-gradient(135deg, #4c1d95, #7c3aed)",
  "linear-gradient(135deg, #312e81, #6366f1)",
  "linear-gradient(135deg, #581c87, #a855f7)",
  "linear-gradient(135deg, #2e1065, #6d28d9)",
];

function fallbackFor(course: CourseSummary) {
  const seed = course.slug.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
  return FALLBACK_GRADIENTS[seed % FALLBACK_GRADIENTS.length];
}

/**
 * A soft, app-like course tile: the banner sits inset in the card with its
 * own rounded corners and always fills its frame (object-cover), so there are
 * never coloured bars around the image.
 */
export default function CourseCard({ course }: { course: CourseSummary }) {
  const [coverOk, setCoverOk] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const unlocked = course.hasAccess;
  const action = unlocked ? "Practise" : course.isFree ? "Start free" : "Get course";
  const href = "/courses/" + course.slug;

  // A cached image can finish before hydration attaches onLoad.
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) setLoaded(true);
  }, []);

  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.985 }}
      transition={spring}
      className="group soft-card flex h-full flex-col overflow-hidden rounded-[1.6rem] p-2 transition-shadow duration-300 hover:shadow-[var(--shadow-lg)]"
    >
      <div className="relative shrink-0 overflow-hidden rounded-[1.15rem]">
        <Link
          href={href}
          className="block focus-visible:outline-none"
          aria-label={course.title + (course.code ? " (" + course.code + ")" : "")}
        >
          {course.coverImageUrl && coverOk ? (
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-muted">
              {!loaded && <div aria-hidden className="skeleton absolute inset-0 !rounded-none" />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={imgRef}
                src={course.coverImageUrl}
                alt={course.title + " banner"}
                loading="lazy"
                onLoad={() => setLoaded(true)}
                onError={() => setCoverOk(false)}
                className={cn(
                  "absolute inset-0 h-full w-full object-cover object-center transition-[transform,opacity] duration-700 ease-out group-hover:scale-[1.05]",
                  loaded ? "opacity-100" : "opacity-0"
                )}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-black/0 to-black/10"
              />
            </div>
          ) : (
            <div
              aria-hidden
              className="flex aspect-[16/9] w-full items-center justify-center"
              style={{ backgroundImage: fallbackFor(course) }}
            >
              <BookOpen className="h-10 w-10 text-white/70" />
            </div>
          )}
        </Link>

        {course.code && (
          <span className="pointer-events-none absolute left-3 top-3 z-10 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold tracking-wide text-[#3b0764] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.25)] backdrop-blur">
            {course.code}
          </span>
        )}

        <ShareCourseButton
          slug={course.slug}
          title={course.title}
          className="absolute right-3 top-3 z-10"
        />
      </div>

      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-sans text-[17px] font-bold leading-snug tracking-tight">{course.title}</h3>
            {course.subject && (
              <p className="mt-0.5 text-xs font-medium text-muted-foreground">{course.subject}</p>
            )}
          </div>
          {unlocked ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {course.isFree ? "Free" : "Unlocked"}
            </span>
          ) : null}
        </div>

        {course.description && (
          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
            {course.description}
          </p>
        )}

        <div className="mt-3.5 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
            <ListChecks className="h-3.5 w-3.5" />
            {course.questionCount.toLocaleString()} question{course.questionCount === 1 ? "" : "s"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {course.durationMinutes ? course.durationMinutes + " min" : "Your timer"}
          </span>
          {course.bestPercentage !== null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-semibold text-accent-soft-foreground">
              <Trophy className="h-3.5 w-3.5" />
              Best {course.bestPercentage}%
            </span>
          )}
        </div>

        <div className="mt-auto pt-4">
          <Button asChild className="w-full">
            <Link href={href}>
              {action}
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

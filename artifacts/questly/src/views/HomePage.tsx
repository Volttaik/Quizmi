"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  ListChecks,
  Search,
  Sparkles,
  Target,
  X,
} from "lucide-react";

import Logo from "@/components/Brand";
import CourseCard from "@/components/CourseCard";
import { Float, Reveal, Stagger, StaggerItem, ease, spring } from "@/components/Motion";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { CourseSummary } from "@/lib/types";

const STEPS = [
  {
    title: "Choose a course",
    body: "Search by course title or code, then read exactly what the assessment covers.",
    icon: BookOpen,
  },
  {
    title: "Set the conditions",
    body: "Pick how many questions to answer, choose a timer, and decide when results appear.",
    icon: ListChecks,
  },
  {
    title: "Answer & learn",
    body: "Get feedback on every question and a short explanation where the course provides one.",
    icon: Target,
  },
  {
    title: "Track progress",
    body: "See your accuracy and previous attempts at a glance, and retake whenever you like.",
    icon: Clock,
  },
];

const fadeUp = (delay: number) => ({
  initial: { opacity: 0, y: 18, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)" },
  transition: { delay, duration: 0.7, ease },
});

type HomePageProps = {
  initialCourses: CourseSummary[];
  initialSubjects: string[];
  initialError: string | null;
};

export default function HomePage({ initialCourses, initialSubjects, initialError }: HomePageProps) {
  const { isSignedIn } = useUser();
  const [courses, setCourses] = useState<CourseSummary[]>(initialCourses);
  const [subjects, setSubjects] = useState<string[]>(initialSubjects);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [subject, setSubject] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);
  const [reloadKey, setReloadKey] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const skippedInitialFetch = useRef(false);
  const resultsRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 280);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    // The server already provided the first page of courses. If it failed, the
    // client retries immediately so the page can recover without a reload.
    if (!skippedInitialFetch.current && reloadKey === 0 && debounced === "" && subject === "all") {
      skippedInitialFetch.current = true;
      if (!initialError) return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const params = new URLSearchParams({ limit: "12" });
    if (debounced) params.set("q", debounced);
    if (subject !== "all") params.set("subject", subject);

    setLoading(true);
    setError(null);

    fetch("/api/courses?" + params.toString(), { signal: controller.signal })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(payload?.error ?? "Course search failed");
        return payload as { courses: CourseSummary[]; subjects: string[] };
      })
      .then((data) => {
        setCourses(Array.isArray(data.courses) ? data.courses : []);
        if (Array.isArray(data.subjects) && data.subjects.length > 0) {
          setSubjects(data.subjects);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Courses could not be loaded");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, subject, reloadKey]);

  const isFiltering = debounced.length > 0 || subject !== "all";

  const scrollToCourses = () => {
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const courseCountLabel = useMemo(() => {
    if (loading) return "Searching…";
    const count = courses.length;
    return count + " course" + (count === 1 ? "" : "s") + (debounced ? " found" : " published");
  }, [courses.length, debounced, loading]);

  return (
    <div className="overflow-x-clip">
      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="hero-stage relative overflow-hidden">
        <div aria-hidden className="hero-orb orb-float-slow -left-24 -top-20 h-80 w-80 opacity-60" />

        <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 sm:pt-14 md:grid-cols-[1.05fr_1fr] lg:pb-24">
          <div className="min-w-0">
            <motion.span
              {...fadeUp(0)}
              className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/80 px-3.5 py-1.5 text-xs font-semibold text-accent-soft-foreground shadow-[var(--shadow-sm)] backdrop-blur"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" />
              Exam practice that feels rewarding
            </motion.span>

            <motion.h1 {...fadeUp(0.08)} className="mt-5 max-w-[36rem] text-display-xl text-foreground">
              Find your course. <span className="text-gradient">Practise smarter.</span>
            </motion.h1>

            <motion.p {...fadeUp(0.16)} className="lede mt-5 max-w-[31rem]">
              Explore your courses and practice with questions to prepare for your exams.
            </motion.p>

            <motion.div {...fadeUp(0.24)} className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button
                size="lg"
                onClick={() => {
                  searchRef.current?.focus();
                  searchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
              >
                Explore courses
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/courses">Browse the catalogue</Link>
              </Button>
            </motion.div>

            <motion.form
              {...fadeUp(0.32)}
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                setDebounced(search.trim());
                scrollToCourses();
              }}
              className="soft-card mt-8 flex max-w-[34rem] items-center gap-2 rounded-full p-1.5 pl-4 transition-shadow duration-300 focus-within:shadow-[0_0_0_4px_hsl(var(--accent)/0.15),var(--shadow-card)]"
            >
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
              <input
                id="course-search"
                ref={searchRef}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search courses by name or code"
                placeholder="e.g. DECN 101 or Economics"
                className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <Button type="submit" className="h-11 shrink-0 px-5">
                Search
              </Button>
            </motion.form>
          </div>

          {/* Illustration with floating feedback chips */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ ...spring, delay: 0.25 }}
            className="relative mx-auto w-full max-w-md md:max-w-none"
          >
            <Float distance={8} duration={7}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.fillout.com/963429/25a30c992be008ed/generated-images/udBkwgqGPs11BFNRSZtgqC/img_qf6duTCrcBd7DYs8.jpg"
                alt="A student practising for exams on QUIZMI"
                className="illustration relative w-full"
              />
            </Float>

            <motion.div
              initial={{ opacity: 0, x: -16, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ ...spring, delay: 0.75 }}
              className="absolute left-0 top-[14%] hidden sm:block"
            >
              <Float distance={6} duration={5} delay={0.4}>
                <div className="soft-card flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-success/10 text-success">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold leading-tight">Correct!</p>
                    <p className="text-[11px] text-muted-foreground">+1 mark</p>
                  </div>
                </div>
              </Float>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 16, scale: 0.9 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              transition={{ ...spring, delay: 0.95 }}
              className="absolute bottom-[10%] right-0 hidden sm:block"
            >
              <Float distance={7} duration={6} delay={1}>
                <div className="soft-card flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-warning/15 text-warning">
                    <Flame className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold leading-tight">On fire</p>
                    <p className="text-[11px] text-muted-foreground">5 in a row</p>
                  </div>
                </div>
              </Float>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ── Course catalogue ─────────────────────────────────────────────── */}
      <section
        ref={resultsRef}
        id="courses"
        className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6"
      >
        <Reveal className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold sm:text-2xl">
              {isFiltering && debounced
                ? "Courses matching “" + debounced + "”"
                : "Find the course you're preparing for"}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Each course is built from real questions, with its own timer, question pool and pass
              mark.
            </p>
          </div>
          <p className="text-xs font-medium text-muted-foreground">{courseCountLabel}</p>
        </Reveal>

        {subjects.length > 0 && (
          <div className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {["all", ...subjects].map((option) => {
              const active = subject === option;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setSubject(option)}
                  aria-pressed={active}
                  className={cn(
                    "relative shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-200",
                    active
                      ? "text-primary-foreground"
                      : "bg-card text-foreground shadow-[var(--shadow-sm)] hover:bg-accent-soft"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="home-subject-pill"
                      transition={spring}
                      className="absolute inset-0 rounded-full bg-primary shadow-[0_6px_16px_-6px_hsl(var(--primary)/0.55)]"
                    />
                  )}
                  <span className="relative">{option === "all" ? "All subjects" : option}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-7">
          {error ? (
            <div className="soft-card rounded-3xl px-6 py-12 text-center">
              <p className="text-sm font-semibold text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-5"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Try again
              </Button>
            </div>
          ) : loading ? (
            <div className="grid gap-5 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton h-80 rounded-[1.6rem]" />
              ))}
            </div>
          ) : courses.length === 0 ? (
            <Reveal className="soft-card rounded-[2rem] p-8 text-center sm:p-10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.fillout.com/963429/25a30c992be008ed/generated-images/kqE6DJfVb4kfyvFpXrANWB/img_Gbb060i8mogzy-Zs.jpg"
                alt=""
                className="illustration mx-auto w-44 sm:w-52"
              />
              <h3 className="mt-2 text-xl font-semibold">
                {isFiltering ? "No courses match that search" : "No courses published yet"}
              </h3>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
                {isFiltering
                  ? "Try a different course name or code, or clear the filters to see everything."
                  : "Courses will appear here as soon as they are added to the catalogue."}
              </p>
              {isFiltering && (
                <Button
                  variant="outline"
                  className="mt-6"
                  onClick={() => {
                    setSearch("");
                    setDebounced("");
                    setSubject("all");
                  }}
                >
                  Clear the search
                </Button>
              )}
            </Reveal>
          ) : (
            <>
              <Stagger key={debounced + "|" + subject} inView={false} className="grid gap-5 md:grid-cols-2">
                {courses.map((course) => (
                  <StaggerItem key={course.id} className="min-w-0">
                    <CourseCard course={course} />
                  </StaggerItem>
                ))}
              </Stagger>
              <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
                <Button asChild variant="outline" size="lg">
                  <Link href="/courses">
                    Browse the full catalogue
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                {!isSignedIn && (
                  <Button asChild size="lg">
                    <Link href="/sign-up">Create a free account</Link>
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────────── */}
      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6">
        <Reveal>
          <p className="eyebrow">Four simple steps</p>
          <h2 className="mt-2 text-xl font-semibold sm:text-2xl">How QUIZMI works</h2>
        </Reveal>
        <Stagger className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <StaggerItem key={step.title} className="soft-card soft-card-hover rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-primary text-white shadow-[0_8px_18px_-8px_hsl(var(--accent)/0.7)]">
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-bold text-muted-foreground/70">0{index + 1}</span>
              </div>
              <h3 className="mt-5 font-sans text-base font-bold tracking-tight">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* ── Feature cards with illustrations ─────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          <Reveal className="soft-card overflow-hidden rounded-[2rem] p-6 sm:p-8">
            <div className="illus-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.fillout.com/963429/25a30c992be008ed/generated-images/bPezhw2p5JtqdGXVhzkeE2/img_jhcn1fIiA53eMvXX.jpg"
                alt="Tapping an answer on a phone"
                className="illustration mx-auto w-full max-w-[17rem]"
              />
            </div>
            <h2 className="mt-6 text-xl font-semibold sm:text-2xl">Practice that feels rewarding</h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
              Every answer gets a clear verdict, a spoken cue and a short explanation where the
              course provides one. Build a streak and QUIZMI cheers you on.
            </p>
          </Reveal>
          <Reveal delay={0.12} className="soft-card overflow-hidden rounded-[2rem] p-6 sm:p-8">
            <div className="illus-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.fillout.com/963429/25a30c992be008ed/generated-images/3b1rWL3tb8GhqaqTF9JdKQ/img_ZOsiD5zAc_OSdu53.jpg"
                alt="A student reviewing their progress"
                className="illustration mx-auto w-full max-w-[19rem]"
              />
            </div>
            <h2 className="mt-6 text-xl font-semibold sm:text-2xl">Know where you stand</h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">
              After each session you get your score, accuracy, time taken and a question-by-question
              review. Your history tracks how you improve over time.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ── Closing call to action ───────────────────────────────────────── */}
      <section className="px-4 py-12 sm:px-6">
        <Reveal className="brand-gradient relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] px-6 py-14 text-center text-white shadow-[var(--shadow-xl)] sm:px-12">
          <div aria-hidden className="hero-orb orb-float-slow -right-16 -top-20 h-64 w-64 opacity-50" />
          <div aria-hidden className="hero-orb orb-float-slower -bottom-24 -left-10 h-56 w-56 opacity-40" />
          <h2 className="relative text-2xl font-semibold sm:text-3xl">Your first answer is waiting.</h2>
          <p className="relative mx-auto mt-3.5 max-w-lg text-[15px] leading-relaxed text-white/75">
            Open a course, set your question count and timer, and take a computer-based assessment
            with a full result report at the end.
          </p>
          <Button
            asChild
            size="lg"
            className="relative mt-8 bg-white text-[#3b0764] shadow-[0_10px_30px_-10px_rgba(0,0,0,0.45)] hover:bg-white/95"
          >
            <Link href={isSignedIn ? "/courses" : "/sign-up"}>
              {isSignedIn ? "Explore courses" : "Create your account"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </Reveal>
      </section>

      <footer className="border-t border-border/60 bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-muted-foreground">
              Course-based computer-based testing
            </p>
          </div>
          <nav className="flex flex-wrap gap-6 text-sm text-muted-foreground">
            <Link href="/courses" className="transition-colors hover:text-foreground">
              Courses
            </Link>
            <Link href="/demo" className="transition-colors hover:text-foreground">
              Free demo
            </Link>
            <Link href="/sign-in" className="transition-colors hover:text-foreground">
              Sign in
            </Link>
          </nav>
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} QUIZMI.
          </p>
        </div>
      </footer>
    </div>
  );
}

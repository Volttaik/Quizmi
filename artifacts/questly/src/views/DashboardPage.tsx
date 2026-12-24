"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clock,
  Flame,
  LayoutDashboard,
  Search,
  Target,
  Trophy,
  UserRound,
} from "lucide-react";

import Avatar from "@/components/Avatar";
import CourseCard from "@/components/CourseCard";
import { Float, Reveal, Stagger, StaggerItem, ease } from "@/components/Motion";
import { Button } from "@/components/ui/button";
import { formatRelative } from "@/lib/format";
import { attemptStatusMeta } from "@/lib/attempt-status";
import { useSessionRequest } from "@/lib/use-session-request";
import type { DashboardData } from "@/lib/types";

function Stat({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Target;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="soft-card soft-card-hover h-full rounded-3xl p-4 sm:p-5">
      <span className={"flex h-10 w-10 items-center justify-center rounded-2xl " + tone}>
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-2xl font-extrabold tracking-tight">{value}</p>
      <p className="mt-0.5 text-xs font-semibold text-muted-foreground sm:text-sm">{label}</p>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const sessionFetch = useSessionRequest();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exploreQuery, setExploreQuery] = useState("");

  useEffect(() => {
    let active = true;

    sessionFetch("/api/dashboard", { cache: "no-store" })
      .then(async (outcome) => {
        if (!outcome.ok) {
          if (outcome.failure === "unauthenticated") {
            router.replace("/sign-in?redirect_url=/dashboard");
            return null;
          }
          // A connection or Clerk problem is retryable, never a sign-out.
          throw new Error("We couldn't load your dashboard just now. Try again in a moment.");
        }
        if (!outcome.response.ok) throw new Error("Could not load your dashboard");
        return (await outcome.response.json()) as DashboardData;
      })
      .then((payload) => {
        if (active && payload) setData(payload);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Could not load your dashboard");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [router, sessionFetch]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="skeleton h-48 rounded-[2rem]" />
        <div className="mt-6 grid grid-cols-3 gap-4">
          <div className="skeleton h-28 rounded-3xl" />
          <div className="skeleton h-28 rounded-3xl" />
          <div className="skeleton h-28 rounded-3xl" />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-3">
          <div className="skeleton h-80 rounded-[1.6rem] lg:col-span-2" />
          <div className="skeleton h-80 rounded-3xl" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-md px-4 py-24 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <LayoutDashboard className="h-6 w-6" />
        </span>
        <h1 className="mt-5 text-xl font-semibold sm:text-2xl">
          We couldn&apos;t load your dashboard
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button className="mt-6 h-11 px-6" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </main>
    );
  }

  if (!data) return null;

  const firstName = data.user.name?.split(" ")[0] ?? "";
  const hasActivity = data.stats.completedAttempts > 0;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  // The featured card reads the server-computed owned list only — an
  // unpurchased course never appears as the dashboard's hero. Learners who
  // own nothing get the empty state below instead.
  const featured = data.purchasedCourses[0];
  const courseHref = featured ? `/courses/${featured.slug}` : "/courses";

  const explore = (event: React.FormEvent) => {
    event.preventDefault();
    const query = exploreQuery.trim();
    router.push(query ? "/courses?q=" + encodeURIComponent(query) : "/courses");
  };

  return (
    <main className="mx-auto max-w-6xl overflow-x-clip px-4 py-8 sm:px-6 sm:py-10">
      {/* Welcome banner */}
      <Reveal className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-accent-soft via-card to-secondary p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div aria-hidden className="hero-orb orb-float-slow -right-20 -top-24 h-64 w-64 opacity-40" />
        <div className="relative grid items-center gap-6 sm:grid-cols-[1fr_auto]">
          <div className="min-w-0">
            <div className="flex items-center gap-3.5">
              <Avatar
                name={data.user.name || "You"}
                src={data.user.avatarUrl}
                size={52}
                className="ring-4 ring-card"
              />
              <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{greet},</p>
                <h1 className="truncate text-2xl font-semibold sm:text-3xl">{firstName || "there"}</h1>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
              {hasActivity
                ? "You've completed " + data.stats.completedAttempts + " graded attempt" + (data.stats.completedAttempts === 1 ? "" : "s") + ". Keep the momentum going."
                : "Ready for your first practice session? Pick a course and dive in."}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild>
                <Link href={courseHref}>
                  {featured ? "Continue practising" : "Explore courses"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/profile">
                  <UserRound className="h-4 w-4" />
                  Profile
                </Link>
              </Button>
            </div>
          </div>
          <Float className="hidden sm:block" distance={7} duration={6}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.fillout.com/963429/25a30c992be008ed/generated-images/3b1rWL3tb8GhqaqTF9JdKQ/img_ZOsiD5zAc_OSdu53.jpg"
              alt="A student practising on a laptop"
              className="illustration w-56 lg:w-72"
            />
          </Float>
        </div>
      </Reveal>

      {/* Stats */}
      <Stagger inView={false} className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
        <StaggerItem>
          <Stat
            icon={Target}
            label="Avg. accuracy"
            value={data.stats.averagePercentage + "%"}
            tone="bg-accent-soft text-accent-soft-foreground"
          />
        </StaggerItem>
        <StaggerItem>
          <Stat
            icon={Trophy}
            label="Graded"
            value={String(data.stats.completedAttempts)}
            tone="bg-success/10 text-success"
          />
        </StaggerItem>
        <StaggerItem>
          <Stat
            icon={Flame}
            label={hasActivity ? "Best" : "Pass rate"}
            value={hasActivity ? data.stats.bestPercentage + "%" : data.stats.passRate + "%"}
            tone="bg-warning/15 text-warning"
          />
        </StaggerItem>
      </Stagger>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {featured ? (
          <Reveal delay={0.1} className="min-w-0 lg:col-span-2">
            <p className="eyebrow mb-3">Your course</p>
            <CourseCard course={featured} />
          </Reveal>
        ) : (
          <Reveal delay={0.1} className="soft-card rounded-[2rem] p-8 text-center lg:col-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.fillout.com/963429/25a30c992be008ed/generated-images/kqE6DJfVb4kfyvFpXrANWB/img_Gbb060i8mogzy-Zs.jpg"
              alt=""
              className="illustration mx-auto w-40 sm:w-48"
            />
            <h2 className="mt-2 text-base font-semibold sm:text-lg">No unlocked courses yet</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Courses you purchase appear here with your progress. Explore the catalogue for your
              first assessment.
            </p>
            <Button asChild className="mt-5">
              <Link href="/courses">
                Explore courses
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </Reveal>
        )}

        <Reveal delay={0.15} className="soft-card min-w-0 self-start rounded-3xl p-5 sm:p-6">
          <h2 className="font-sans text-base font-bold tracking-tight">By subject</h2>
          {data.subjectPerformance.length === 0 ? (
            <div className="mt-5 rounded-2xl bg-muted/60 p-6 text-center">
              <Target className="mx-auto h-5 w-5 text-muted-foreground" />
              <p className="mt-2 text-sm font-semibold">Progress starts with a result</p>
              <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
                Complete an assessment and your average score by subject appears here.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {data.subjectPerformance.map((subject, index) => (
                <div key={subject.subject}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate text-sm font-medium">{subject.subject}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {subject.averagePercentage}% · {subject.attempts} attempt
                      {subject.attempts === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                      initial={{ width: 0 }}
                      whileInView={{ width: Math.min(100, subject.averagePercentage) + "%" }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, delay: 0.15 + index * 0.08, ease }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Reveal>
      </div>

      <Reveal className="soft-card mt-6 min-w-0 rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-sans text-base font-bold tracking-tight">Recent sessions</h2>
          {hasActivity && (
            <Button asChild size="sm" variant="outline">
              <Link href="/history">History</Link>
            </Button>
          )}
        </div>

        {data.recentResults.length === 0 ? (
          <div className="mt-5 rounded-2xl bg-muted/60 p-6 text-center">
            <p className="text-sm font-semibold">No sessions yet</p>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">
              Your first quiz is one click away. Pick a few questions and see how you do.
            </p>
            <Button asChild className="mt-4">
              <Link href={courseHref}>Start your first quiz</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-3 space-y-1">
            {data.recentResults.slice(0, 5).map((result, index) => (
              <li
                key={result.attemptId}
                className="animate-fade-up"
                style={{ animationDelay: 120 + index * 60 + "ms" }}
              >
                <Link
                  href={
                    result.status === "in_progress"
                      ? "/exam/" + result.attemptId
                      : "/results/" + result.attemptId
                  }
                  className="group flex items-center justify-between gap-3 rounded-2xl px-3 py-3 transition-colors duration-200 hover:bg-accent-soft/60"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-foreground">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{result.courseTitle}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {result.hasResult
                        ? attemptStatusMeta(result.status).label + " · " + formatRelative(result.submittedAt)
                        : attemptStatusMeta(result.status).label + " · " + result.answeredCount + "/" + result.totalQuestions + " answered"}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-2 text-base font-bold">
                    {result.hasResult ? (
                      <>
                        {result.score}/{result.totalMarks}
                      </>
                    ) : (
                      <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {result.status === "in_progress" ? "Resume" : "No score"}
                      </span>
                    )}
                    <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Reveal>

      <section className="mt-10">
        <Reveal className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold sm:text-xl">Explore something new</h2>
            <p className="text-sm text-muted-foreground">
              Search the full catalogue by course name or code.
            </p>
          </div>
          <Link
            href="/courses"
            className="shrink-0 text-sm font-semibold text-accent transition-colors hover:text-primary"
          >
            View all
          </Link>
        </Reveal>

        <form
          onSubmit={explore}
          role="search"
          className="soft-card mt-4 flex max-w-xl items-center gap-2 rounded-full p-1.5 pl-4 transition-shadow duration-300 focus-within:shadow-[0_0_0_4px_hsl(var(--accent)/0.15),var(--shadow-card)]"
        >
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            value={exploreQuery}
            onChange={(event) => setExploreQuery(event.target.value)}
            aria-label="Search the catalogue"
            placeholder="Course name or code"
            className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit" className="shrink-0">
            Search
          </Button>
        </form>

        {data.recommended.length === 0 ? (
          <p className="mt-5 rounded-3xl bg-muted/60 p-6 text-center text-sm text-muted-foreground">
            Every published course is already in your library, or the catalogue is empty.
          </p>
        ) : (
          <Stagger className="mt-5 grid gap-5 md:grid-cols-2">
            {data.recommended.slice(0, 2).map((course) => (
              <StaggerItem key={course.id} className="min-w-0">
                <CourseCard course={course} />
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </section>

      <p className="mt-10 flex items-center gap-3 rounded-2xl bg-muted/70 px-5 py-4 text-xs text-muted-foreground">
        <Clock className="h-4 w-4 shrink-0" />
        Leaving an unfinished assessment ends it. Starting again begins at the first question with a
        fresh timer.
      </p>
    </main>
  );
}

import type { NextRequest } from "next/server";
import { and, asc, eq, inArray, max } from "drizzle-orm";
import { getOptionalSessionUser } from "@/lib/auth";
import { db, problemAnswersTable, problemQuestionsTable } from "@/lib/db";
import { apiError, apiOk } from "@/lib/http";
import { hasCourseAccess, publishedCourseBySlug } from "@/lib/problems";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getOptionalSessionUser();

  try {
    const course = await publishedCourseBySlug(slug);
    if (!course) return apiError("Course not found", 404);

    const [hasAccess, rows] = await Promise.all([
      hasCourseAccess(course, user?.id ?? null),
      db
        .select({
          id: problemQuestionsTable.id,
          chapterNumber: problemQuestionsTable.chapterNumber,
          chapterTitle: problemQuestionsTable.chapterTitle,
          title: problemQuestionsTable.title,
          marks: problemQuestionsTable.marks,
        })
        .from(problemQuestionsTable)
        .where(eq(problemQuestionsTable.courseId, course.id))
        .orderBy(asc(problemQuestionsTable.chapterNumber), asc(problemQuestionsTable.orderIndex)),
    ]);

    const best = new Map<number, number>();
    if (user && rows.length > 0) {
      const bestRows = await db
        .select({ problemId: problemAnswersTable.problemId, best: max(problemAnswersTable.percentage) })
        .from(problemAnswersTable)
        .where(
          and(
            eq(problemAnswersTable.userId, user.id),
            inArray(problemAnswersTable.problemId, rows.map((row) => row.id))
          )
        )
        .groupBy(problemAnswersTable.problemId);
      for (const row of bestRows) if (row.best !== null) best.set(row.problemId, Number(row.best));
    }

    const chapters: { number: number; title: string; problems: { id: number; title: string; marks: number; bestPercentage: number | null }[] }[] = [];
    for (const row of rows) {
      let chapter = chapters.find((c) => c.number === row.chapterNumber);
      if (!chapter) {
        chapter = { number: row.chapterNumber, title: row.chapterTitle, problems: [] };
        chapters.push(chapter);
      }
      chapter.problems.push({ id: row.id, title: row.title, marks: row.marks, bestPercentage: best.get(row.id) ?? null });
    }

    return apiOk({
      course: { slug: course.slug, title: course.title, code: course.code, hasAccess, signedIn: Boolean(user) },
      total: rows.length,
      chapters,
    });
  } catch (error) {
    console.error("GET /api/courses/[slug]/problems failed", error);
    return apiError("Could not load problem questions", 500);
  }
}

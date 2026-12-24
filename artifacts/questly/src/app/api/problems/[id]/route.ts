import type { NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db, problemAnswersTable, problemQuestionsTable } from "@/lib/db";
import { apiError, apiOk, parseId, requireSessionUser } from "@/lib/http";
import { courseById, hasCourseAccess } from "@/lib/problems";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireSessionUser("Sign in to practise problem questions");
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const problemId = parseId(id);
  if (!problemId) return apiError("Problem not found", 404);

  try {
    const problem = await db.query.problemQuestionsTable.findFirst({ where: eq(problemQuestionsTable.id, problemId) });
    if (!problem) return apiError("Problem not found", 404);
    const course = await courseById(problem.courseId);
    if (!course || !course.isPublished) return apiError("Problem not found", 404);
    if (!(await hasCourseAccess(course, auth.user.id))) {
      return apiError("Unlock this course to practise its problem questions", 403);
    }

    const attempts = await db
      .select({
        id: problemAnswersTable.id,
        score: problemAnswersTable.score,
        totalMarks: problemAnswersTable.totalMarks,
        percentage: problemAnswersTable.percentage,
        createdAt: problemAnswersTable.createdAt,
      })
      .from(problemAnswersTable)
      .where(and(eq(problemAnswersTable.userId, auth.user.id), eq(problemAnswersTable.problemId, problem.id)))
      .orderBy(desc(problemAnswersTable.id))
      .limit(10);

    return apiOk({
      problem: {
        id: problem.id,
        title: problem.title,
        scenario: problem.scenario,
        question: problem.question,
        marks: problem.marks,
        chapterNumber: problem.chapterNumber,
        chapterTitle: problem.chapterTitle,
      },
      course: { slug: course.slug, title: course.title, code: course.code },
      attempts,
    });
  } catch (error) {
    console.error("GET /api/problems/[id] failed", error);
    return apiError("Could not load this problem", 500);
  }
}

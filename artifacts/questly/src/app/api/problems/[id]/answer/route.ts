import type { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db, problemAnswersTable, problemQuestionsTable } from "@/lib/db";
import { apiError, apiOk, parseId, readJson, requireSessionUser } from "@/lib/http";
import { gradeProblemAnswer } from "@/lib/problem-grading";
import { courseById, hasCourseAccess } from "@/lib/problems";

const MIN_WORDS = 30;
const MAX_CHARS = 20000;

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireSessionUser("Sign in to submit your answer");
  if (!auth.ok) return auth.response;
  const { id } = await params;
  const problemId = parseId(id);
  if (!problemId) return apiError("Problem not found", 404);

  const body = await readJson<{ answer?: unknown }>(req);
  const answer = typeof body?.answer === "string" ? body.answer.trim() : "";
  const wordCount = answer.split(/\s+/).filter(Boolean).length;
  if (wordCount < MIN_WORDS) return apiError("Write at least " + MIN_WORDS + " words before submitting.", 400);
  if (answer.length > MAX_CHARS) return apiError("Your answer is too long. Keep it under 20,000 characters.", 400);

  try {
    const problem = await db.query.problemQuestionsTable.findFirst({ where: eq(problemQuestionsTable.id, problemId) });
    if (!problem) return apiError("Problem not found", 404);
    const course = await courseById(problem.courseId);
    if (!course || !course.isPublished) return apiError("Problem not found", 404);
    if (!(await hasCourseAccess(course, auth.user.id))) {
      return apiError("Unlock this course to practise its problem questions", 403);
    }

    const result = await gradeProblemAnswer(
      problem.markingScheme,
      { scenario: problem.scenario, question: problem.question },
      answer
    );

    const [saved] = await db
      .insert(problemAnswersTable)
      .values({
        userId: auth.user.id,
        problemId: problem.id,
        answer,
        score: Math.round(result.score),
        totalMarks: result.total,
        percentage: result.percentage,
        feedback: result,
        gradedBy: result.gradedBy,
      })
      .returning({ id: problemAnswersTable.id, createdAt: problemAnswersTable.createdAt });

    return apiOk({
      answerId: saved?.id ?? null,
      result,
      modelAnswer: problem.modelAnswer,
      scheme: problem.markingScheme,
    });
  } catch (error) {
    console.error("POST /api/problems/[id]/answer failed", error);
    return apiError("We couldn't mark your answer just now. Your text is still here, try again.", 500);
  }
}

import type { NextRequest } from "next/server";
import { asc, eq } from "drizzle-orm";
import { getOptionalSessionUser } from "@/lib/auth";
import { db, pastPapersTable } from "@/lib/db";
import { apiError, apiOk } from "@/lib/http";
import { hasCourseAccess, publishedCourseBySlug } from "@/lib/problems";

/** The course's real past question papers, newest session first. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getOptionalSessionUser();
  try {
    const course = await publishedCourseBySlug(slug);
    if (!course) return apiError("Course not found", 404);
    const [hasAccess, papers] = await Promise.all([
      hasCourseAccess(course, user?.id ?? null),
      db
        .select({
          id: pastPapersTable.id,
          title: pastPapersTable.title,
          institution: pastPapersTable.institution,
          session: pastPapersTable.session,
          sourceName: pastPapersTable.sourceName,
          sourceUrl: pastPapersTable.sourceUrl,
        })
        .from(pastPapersTable)
        .where(eq(pastPapersTable.courseId, course.id))
        .orderBy(asc(pastPapersTable.orderIndex), asc(pastPapersTable.id)),
    ]);
    return apiOk({
      course: { slug: course.slug, title: course.title, code: course.code, hasAccess, signedIn: Boolean(user) },
      total: papers.length,
      papers,
    });
  } catch (error) {
    console.error("GET /api/courses/[slug]/problems failed", error);
    return apiError("Could not load past questions", 500);
  }
}

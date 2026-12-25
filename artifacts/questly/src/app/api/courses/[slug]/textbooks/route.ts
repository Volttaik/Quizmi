import type { NextRequest } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db, textbooksTable } from "@/lib/db";
import { getOptionalSessionUser } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { hasCourseAccess, publishedCourseBySlug } from "@/lib/problems";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const course = await publishedCourseBySlug(slug);
    if (!course) return apiError("Course not found", 404);
    const books = await db
      .select({
        id: textbooksTable.id,
        title: textbooksTable.title,
        author: textbooksTable.author,
        description: textbooksTable.description,
        sourceName: textbooksTable.sourceName,
        sourceUrl: textbooksTable.sourceUrl,
        coverImageUrl: textbooksTable.coverImageUrl,
      })
      .from(textbooksTable)
      .where(eq(textbooksTable.courseId, course.id))
      .orderBy(asc(textbooksTable.orderIndex), asc(textbooksTable.id));
    const user = await getOptionalSessionUser();
    const hasAccess = await hasCourseAccess(course, user?.id ?? null);
    return Response.json({
      hasAccess,
      signedIn: Boolean(user),
      course: { slug: course.slug, title: course.title, code: course.code, coverImageUrl: course.coverImageUrl },
      total: books.length,
      books: hasAccess ? books : books.map((b) => ({ ...b, sourceUrl: "" })),
    });
  } catch (error) {
    console.error("GET /api/courses/[slug]/textbooks failed", error);
    return apiError("Could not load textbooks", 500);
  }
}

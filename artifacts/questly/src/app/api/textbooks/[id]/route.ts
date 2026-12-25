import type { NextRequest } from "next/server";
import { getOptionalSessionUser } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { hasCourseAccess } from "@/lib/problems";
import { publishedTextbook } from "@/lib/textbooks";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const row = await publishedTextbook(Number(id));
    if (!row) return apiError("Book not found", 404);
    const { book, course } = row;
    const user = await getOptionalSessionUser();
    const hasAccess = await hasCourseAccess(course, user?.id ?? null);
    return Response.json({
      id: book.id,
      title: book.title,
      author: book.author,
      description: book.description,
      sourceName: book.sourceName,
      sourceUrl: hasAccess ? book.sourceUrl : "",
      coverImageUrl: book.coverImageUrl,
      hasAccess,
      signedIn: Boolean(user),
      course: { slug: course.slug, title: course.title },
    });
  } catch (error) {
    console.error("GET /api/textbooks/[id] failed", error);
    return apiError("Could not load this book", 500);
  }
}

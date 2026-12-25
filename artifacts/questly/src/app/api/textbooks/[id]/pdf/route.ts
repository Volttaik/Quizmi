import type { NextRequest } from "next/server";
import { getOptionalSessionUser } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { hasCourseAccess } from "@/lib/problems";
import { publishedTextbook } from "@/lib/textbooks";

export const runtime = "nodejs";

/**
 * Streams a textbook's PDF to learners who own its course. Only URLs stored on
 * a textbook row are fetched, so this is not an open proxy. Add ?download=1 to
 * save the file instead of previewing it.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const row = await publishedTextbook(Number(id));
    if (!row) return apiError("Book not found", 404);
    const user = await getOptionalSessionUser();
    if (!(await hasCourseAccess(row.course, user?.id ?? null))) {
      return apiError(user ? "Unlock this course to read its books" : "Sign in and unlock this course to read its books", user ? 403 : 401);
    }
    const upstream = await fetch(row.book.pdfUrl, { redirect: "follow" });
    if (!upstream.ok || !upstream.body) return apiError("The book's source is unavailable right now", 502);
    const name = row.book.title.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".pdf";
    const download = req.nextUrl.searchParams.get("download") === "1";
    const headers = new Headers({
      "content-type": "application/pdf",
      "cache-control": "private, max-age=3600",
      "content-disposition": (download ? "attachment" : "inline") + '; filename="' + name + '"',
      "x-content-type-options": "nosniff",
    });
    const length = upstream.headers.get("content-length");
    if (length) headers.set("content-length", length);
    return new Response(upstream.body, { status: 200, headers });
  } catch (error) {
    console.error("GET /api/textbooks/[id]/pdf failed", error);
    return apiError("Could not open this book", 502);
  }
}

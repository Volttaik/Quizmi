import type { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getOptionalSessionUser } from "@/lib/auth";
import { db, coursesTable, pastPapersTable } from "@/lib/db";
import { apiError } from "@/lib/http";
import { hasCourseAccess } from "@/lib/problems";

export const runtime = "nodejs";

/**
 * Serves a past paper's PDF to anyone with access to its course. Add
 * ?download=1 to save it instead of opening it in the browser.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const paperId = Number(id);
  if (!Number.isInteger(paperId) || paperId <= 0) return apiError("Paper not found", 404);
  try {
    const rows = await db
      .select({ paper: pastPapersTable, course: coursesTable })
      .from(pastPapersTable)
      .innerJoin(coursesTable, eq(coursesTable.id, pastPapersTable.courseId))
      .where(eq(pastPapersTable.id, paperId))
      .limit(1);
    const row = rows[0];
    if (!row || !row.course.isPublished) return apiError("Paper not found", 404);
    const user = await getOptionalSessionUser();
    if (!(await hasCourseAccess(row.course, user?.id ?? null))) return apiError("Unlock this course to get its past questions", 403);

    const source = row.paper.pdfUrl.startsWith("/") ? new URL(row.paper.pdfUrl, req.url).toString() : row.paper.pdfUrl;
    const upstream = await fetch(source, { redirect: "follow" });
    if (!upstream.ok || !upstream.body) return apiError("This paper's source is unavailable right now", 502);
    const name = (row.paper.title + " " + row.paper.session).replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".pdf";
    const download = req.nextUrl.searchParams.get("download") === "1";
    const headers = new Headers({
      "content-type": "application/pdf",
      "content-disposition": (download ? "attachment" : "inline") + '; filename="' + name + '"',
      "cache-control": "private, max-age=3600",
    });
    const length = upstream.headers.get("content-length");
    if (length) headers.set("content-length", length);
    return new Response(upstream.body, { status: 200, headers });
  } catch (error) {
    console.error("GET /api/papers/[id]/pdf failed", error);
    return apiError("Could not open this paper", 502);
  }
}

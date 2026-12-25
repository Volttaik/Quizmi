import type { NextRequest } from "next/server";
import { apiError } from "@/lib/http";
import { publishedTextbook } from "@/lib/textbooks";

export const runtime = "nodejs";

/**
 * Streams a textbook's PDF from its public source so pdf.js in the browser can
 * read it (most sources send no CORS headers). Only URLs stored on a textbook
 * row are fetched, so this is not an open proxy.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const row = await publishedTextbook(Number(id));
    if (!row) return apiError("Book not found", 404);
    const upstream = await fetch(row.book.pdfUrl, { redirect: "follow" });
    if (!upstream.ok || !upstream.body) return apiError("The book's source is unavailable right now", 502);
    const headers = new Headers({
      "content-type": "application/pdf",
      "cache-control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
    });
    const length = upstream.headers.get("content-length");
    if (length) headers.set("content-length", length);
    return new Response(upstream.body, { status: 200, headers });
  } catch (error) {
    console.error("GET /api/textbooks/[id]/pdf failed", error);
    return apiError("Could not open this book", 502);
  }
}

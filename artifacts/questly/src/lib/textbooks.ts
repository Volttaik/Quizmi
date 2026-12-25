import { eq } from "drizzle-orm";
import { db, coursesTable, textbooksTable } from "@/lib/db";

/** A textbook together with its course, only when that course is published. */
export async function publishedTextbook(id: number) {
  if (!Number.isInteger(id) || id <= 0) return null;
  const rows = await db
    .select({ book: textbooksTable, course: coursesTable })
    .from(textbooksTable)
    .innerJoin(coursesTable, eq(coursesTable.id, textbooksTable.courseId))
    .where(eq(textbooksTable.id, id))
    .limit(1);
  const row = rows[0];
  if (!row || !row.course.isPublished) return null;
  return row;
}

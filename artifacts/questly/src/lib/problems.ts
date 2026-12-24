import { and, eq } from "drizzle-orm";
import { db, coursesTable, purchasesTable, type Course } from "@/lib/db";

/** Free courses are open to everyone; paid courses need a purchase. */
export async function hasCourseAccess(course: Course, userId: number | null): Promise<boolean> {
  if (course.priceKobo === 0) return true;
  if (!userId) return false;
  const rows = await db
    .select({ id: purchasesTable.id })
    .from(purchasesTable)
    .where(and(eq(purchasesTable.userId, userId), eq(purchasesTable.courseId, course.id)))
    .limit(1);
  return rows.length > 0;
}

export async function publishedCourseBySlug(slug: string): Promise<Course | null> {
  const course = await db.query.coursesTable.findFirst({ where: eq(coursesTable.slug, slug) });
  return course && course.isPublished ? course : null;
}

export async function courseById(id: number): Promise<Course | null> {
  const course = await db.query.coursesTable.findFirst({ where: eq(coursesTable.id, id) });
  return course ?? null;
}

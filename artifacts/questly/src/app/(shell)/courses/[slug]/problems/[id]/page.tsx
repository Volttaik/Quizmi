import { redirect } from "next/navigation";

/** Practice problem questions were replaced by real past papers. */
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect("/courses/" + slug + "/problems");
}

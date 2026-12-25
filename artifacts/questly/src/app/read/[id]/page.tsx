import BookReader from "@/components/reader/BookReader";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookReader id={id} />;
}

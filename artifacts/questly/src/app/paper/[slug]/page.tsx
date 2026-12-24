import { Suspense } from "react";
import ExamPaperPage from "@/views/problems/ExamPaperPage";

export const metadata = { title: "Exam paper · Quizmi" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ExamPaperPage />
    </Suspense>
  );
}

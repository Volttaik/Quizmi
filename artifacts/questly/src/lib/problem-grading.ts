import type { ProblemMarkingScheme } from "@/lib/db";

export type GradedPoint = { point: string; authorities: string[]; marks: number; awarded: number };
export type GradedSection = {
  key: string;
  label: string;
  marks: number;
  awarded: number;
  feedback: string;
  points: GradedPoint[];
};
export type GradeResult = {
  score: number;
  total: number;
  percentage: number;
  summary: string;
  sections: GradedSection[];
  gradedBy: "ai" | "keyword";
};

const STOP = new Set(
  "the and for that with this from which whether under shall have been were their there into such than then upon also only what when where would could should does section court held case state law".split(
    " "
  )
);

function words(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3 && !STOP.has(w))
  );
}

const half = (n: number) => Math.round(n * 2) / 2;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** True when the answer cites the authority: a case by its first party, or a section by number. */
function authorityCited(answerLower: string, authority: string): boolean {
  const caseName = authority.match(/^([A-Z][A-Za-z'.-]+)[^,]*?\sv\.?\s/);
  if (caseName && answerLower.includes(caseName[1].toLowerCase())) return true;
  const numbers = authority.match(/\d{1,3}/g) ?? [];
  if (/^s{1,2}\.|CFRN|Constitution|Item|Schedule/i.test(authority)) {
    return numbers.some((n) => new RegExp("(s|section|ss|sections|item)\\.?\\s*" + n + "\\b").test(answerLower));
  }
  const key = authority.split(/[\s,;()]/).find((w) => w.length > 4);
  return key ? answerLower.includes(key.toLowerCase()) : false;
}

function sectionFeedback(awarded: number, marks: number, label: string, missed: string[]): string {
  const ratio = marks ? awarded / marks : 0;
  const lead =
    ratio >= 0.85
      ? "Strong. You covered this well."
      : ratio >= 0.5
        ? "Partly covered."
        : ratio > 0
          ? "Thin on " + label.toLowerCase() + "."
          : "Missing: this part of the answer earned no marks.";
  return missed.length ? lead + " Still to address: " + missed.join("; ") + "." : lead;
}

function summaryFor(percentage: number): string {
  if (percentage >= 70) return "Excellent answer. It tracks the marking scheme closely and is well supported.";
  if (percentage >= 55) return "Good answer. Tighten the weaker sections below to reach a distinction.";
  if (percentage >= 45) return "Pass. The structure is there but key law or application points are missing.";
  return "Below the pass mark. Revisit the issues, the governing law and how it applies to these facts.";
}

function finalize(scheme: ProblemMarkingScheme, sections: GradedSection[], gradedBy: GradeResult["gradedBy"], summary?: string): GradeResult {
  const total = scheme.total || sections.reduce((sum, s) => sum + s.marks, 0);
  const score = half(sections.reduce((sum, s) => sum + s.awarded, 0));
  const percentage = total ? Math.round((score / total) * 100) : 0;
  return { score, total, percentage, sections, gradedBy, summary: summary || summaryFor(percentage) };
}

/** Deterministic fallback: overlap between the answer and each scheme point, plus cited authorities. */
export function keywordGrade(scheme: ProblemMarkingScheme, answer: string): GradeResult {
  const lower = answer.toLowerCase();
  const answerWords = words(answer);
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;

  const sections = scheme.sections.map((section) => {
    const points = section.points.map((p) => {
      const authorities = p.authorities ?? [];
      let ratio: number;
      if (section.key === "presentation") {
        const signposts = ["issue", "rule", "law", "apply", "application", "conclusion", "advise"].filter((w) => lower.includes(w)).length;
        ratio = (wordCount >= 150 ? 0.5 : wordCount >= 80 ? 0.25 : 0) + (signposts >= 3 ? 0.5 : signposts >= 1 ? 0.25 : 0);
      } else {
        const pointWords = Array.from(words(p.point));
        const overlap = pointWords.length ? pointWords.filter((w) => answerWords.has(w)).length / pointWords.length : 0;
        ratio = Math.min(1, overlap * 1.6);
        if (authorities.length) {
          const cited = authorities.filter((a) => authorityCited(lower, a)).length / authorities.length;
          ratio = Math.min(1, ratio * 0.6 + cited * 0.6);
        }
      }
      return { point: p.point, authorities, marks: p.marks, awarded: half(clamp(p.marks * ratio, 0, p.marks)) };
    });
    const awarded = half(points.reduce((sum, p) => sum + p.awarded, 0));
    const missed = points.filter((p) => p.awarded < p.marks / 2).map((p) => p.point);
    return {
      key: section.key,
      label: section.label,
      marks: section.marks,
      awarded,
      feedback: sectionFeedback(awarded, section.marks, section.label, missed.slice(0, 3)),
      points,
    };
  });

  return finalize(scheme, sections, "keyword");
}

const SYSTEM_PROMPT = [
  "You are a strict but fair Nigerian law examiner marking a student's answer to a problem question.",
  "Mark ONLY against the marking scheme you are given. For every point in every section, award between 0 and that point's marks, in steps of 0.5.",
  "Award marks when the student substantively makes the point in their own words; credit correct equivalent authorities (other cases or sections that state the same rule).",
  "Do not award marks for points that are absent, wrong or only hinted at. Never exceed a point's marks.",
  "Return JSON only, in this shape, with sections and points in exactly the same order as the scheme:",
  '{"sections":[{"key":"issues","points":[{"awarded":1.5}],"feedback":"one or two sentences addressed to the student"}],"summary":"two sentences of overall feedback"}',
].join("\n");

async function aiGrade(
  scheme: ProblemMarkingScheme,
  context: { scenario: string; question: string },
  answer: string
): Promise<GradeResult | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(45000),
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: JSON.stringify({ scenario: context.scenario, question: context.question, marking_scheme: scheme, student_answer: answer }),
          },
        ],
      }),
    });
    if (!response.ok) {
      console.error("AI grading failed", response.status, await response.text().catch(() => ""));
      return null;
    }
    const data = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const parsed = JSON.parse(data.choices?.[0]?.message?.content ?? "{}") as {
      sections?: { points?: { awarded?: unknown }[]; feedback?: unknown }[];
      summary?: unknown;
    };

    const sections = scheme.sections.map((section, si) => {
      const graded = parsed.sections?.[si];
      const points = section.points.map((p, pi) => {
        const value = Number(graded?.points?.[pi]?.awarded);
        return {
          point: p.point,
          authorities: p.authorities ?? [],
          marks: p.marks,
          awarded: half(clamp(Number.isFinite(value) ? value : 0, 0, p.marks)),
        };
      });
      const awarded = half(points.reduce((sum, p) => sum + p.awarded, 0));
      const missed = points.filter((p) => p.awarded < p.marks / 2).map((p) => p.point);
      const feedback =
        typeof graded?.feedback === "string" && graded.feedback.trim()
          ? graded.feedback.trim()
          : sectionFeedback(awarded, section.marks, section.label, missed.slice(0, 3));
      return { key: section.key, label: section.label, marks: section.marks, awarded, feedback, points };
    });

    return finalize(scheme, sections, "ai", typeof parsed.summary === "string" ? parsed.summary : undefined);
  } catch (error) {
    console.error("AI grading error", error);
    return null;
  }
}

/** AI marking against the scheme when OPENAI_API_KEY is set; otherwise the keyword matcher. */
export async function gradeProblemAnswer(
  scheme: ProblemMarkingScheme,
  context: { scenario: string; question: string },
  answer: string
): Promise<GradeResult> {
  return (await aiGrade(scheme, context, answer)) ?? keywordGrade(scheme, answer);
}

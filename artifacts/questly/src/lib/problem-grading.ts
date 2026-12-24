import type { ProblemMarkingScheme } from "@/lib/db";

/**
 * Problem-question marking with no AI. Every point in the marking scheme is
 * scored by how closely the student's answer expresses the same idea:
 *   1. concept coverage  – stemmed key terms of the point found in the answer,
 *                          with legal synonyms counted as the same idea;
 *   2. phrase closeness  – the best-matching sentence/window of the answer
 *                          measured against the point (cosine similarity);
 *   3. authorities       – cases cited by party name, sections by number.
 * Structure (presentation) is scored from length and IRAC signposting.
 */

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
  gradedBy: "algorithm";
};

const STOP = new Set(
  (
    "the a an and or of to in on at by for that with this from which whether under shall have has had been were was is are be " +
    "their there into such than then upon also only what when where would could should does did not its it his her they them " +
    "who whom any all may can must will being some other these those each more most very so as if but nor about against between"
  ).split(" ")
);

/** Words with the same legal meaning map to one canonical form. */
const SYNONYMS: Record<string, string> = {
  unconstitutional: "void", invalid: "void", null: "void", nullity: "void", illegal: "unlawful", wrongful: "unlawful",
  ultra: "void", vires: "void", inconsistent: "void", inconsistency: "void",
  plaintiff: "claimant", appellant: "claimant", applicant: "claimant", petitioner: "claimant",
  defendant: "respondent", accused: "respondent",
  president: "executive", governor: "executive", executive: "executive",
  assembly: "legislature", parliament: "legislature", legislature: "legislature", lawmakers: "legislature",
  court: "court", tribunal: "court", judiciary: "court", judge: "court", judges: "court",
  right: "right", rights: "right", freedom: "right", liberty: "right",
  agreement: "contract", contract: "contract", bargain: "contract",
  breach: "breach", violation: "breach", infringement: "breach", contravention: "breach", infringe: "breach", violate: "breach",
  damages: "compensation", compensation: "compensation", remedy: "remedy", relief: "remedy",
  liable: "liable", liability: "liable", responsible: "liable",
  negligence: "negligent", negligent: "negligent", careless: "negligent", carelessness: "negligent",
  intention: "intent", intent: "intent", intend: "intent", intended: "intent", mens: "intent", rea: "intent",
  offer: "offer", proposal: "offer", acceptance: "accept", accepted: "accept", accepts: "accept",
  consideration: "consideration", trust: "trust", trustee: "trust", trustees: "trust", beneficiary: "beneficiary",
  custom: "custom", customary: "custom", native: "custom", repugnancy: "repugnant", repugnant: "repugnant",
  federal: "federal", federation: "federal", centre: "federal", state: "state", states: "state",
  supreme: "supreme", supremacy: "supreme", paramount: "supreme",
  hearing: "hearing", heard: "hearing", audi: "hearing", partem: "hearing", alteram: "hearing", bias: "bias", nemo: "bias",
  kill: "kill", killed: "kill", killing: "kill", death: "kill", murder: "murder", manslaughter: "manslaughter",
  property: "property", land: "land", estate: "land", lease: "lease", tenant: "lease", landlord: "lease",
  marriage: "marriage", spouse: "marriage", husband: "marriage", wife: "marriage", divorce: "divorce", dissolution: "divorce",
};

function stem(word: string): string {
  if (SYNONYMS[word]) return SYNONYMS[word];
  let w = word;
  for (const suffix of ["ational", "ization", "fulness", "ousness", "iveness", "ments", "ment", "ness", "ings", "ing", "ions", "ion", "edly", "ed", "ies", "es", "s", "ly", "al", "ity", "ive"]) {
    if (w.length - suffix.length >= 4 && w.endsWith(suffix)) {
      w = w.slice(0, -suffix.length);
      break;
    }
  }
  return SYNONYMS[w] ?? w;
}

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w))
    .map(stem);
}

function vector(list: string[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const t of list) m.set(t, (m.get(t) ?? 0) + 1);
  return m;
}

function cosine(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0, na = 0, nb = 0;
  for (const [k, v] of a) { na += v * v; const o = b.get(k); if (o) dot += v * o; }
  for (const v of b.values()) nb += v * v;
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** Overlapping windows of the answer (~2 sentences) so a point is compared with the closest passage. */
function windows(answerTokens: string[], size: number): Map<string, number>[] {
  if (answerTokens.length <= size) return [vector(answerTokens)];
  const out: Map<string, number>[] = [];
  const step = Math.max(4, Math.floor(size / 2));
  for (let i = 0; i < answerTokens.length; i += step) out.push(vector(answerTokens.slice(i, i + size)));
  return out;
}

const half = (n: number) => Math.round(n * 2) / 2;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** True when the answer cites the authority: a case by a party name, a section by its number. */
function authorityCited(answerLower: string, authority: string): boolean {
  const parties = authority.match(/^(.+?)\s+v\.?\s+(.+?)(?:[\s,(]|$)/);
  if (parties) {
    const names = [parties[1], parties[2]]
      .flatMap((p) => p.split(/\s+/))
      .map((w) => w.replace(/[^A-Za-z'-]/g, "").toLowerCase())
      .filter((w) => w.length > 3 && !["attorney", "general", "state", "federation", "nigeria", "ltd", "limited", "plc", "republic", "commissioner", "the"].includes(w));
    if (names.some((n) => answerLower.includes(n))) return true;
  }
  const numbers = authority.match(/\d{1,3}/g) ?? [];
  if (/(^|\s)(s{1,2}\.|section|order|article|art\.|item|schedule|rule)/i.test(authority) || /CFRN|Constitution|Act|Law|Code/i.test(authority)) {
    if (numbers.some((n) => new RegExp("(s|section|ss|sections|item|article|art|order|rule)\\.?\\s*\\(?" + n + "\\b").test(answerLower))) return true;
  }
  const key = authority.split(/[\s,;()]/).find((w) => w.length > 5 && /^[A-Z]/.test(w));
  return key ? answerLower.includes(key.toLowerCase()) : false;
}

function scorePoint(point: string, authorities: string[], answerTokens: Set<string>, answerWindows: Map<string, number>[], answerLower: string): number {
  const pt = tokens(point);
  const unique = Array.from(new Set(pt));
  const coverage = unique.length ? unique.filter((t) => answerTokens.has(t)).length / unique.length : 0;
  const pv = vector(pt);
  const closeness = answerWindows.reduce((best, w) => Math.max(best, cosine(pv, w)), 0);
  // Ideas, not exact wording: coverage of key concepts carries most weight, closeness rewards the idea being expressed together.
  let ratio = Math.min(1, coverage * 1.35) * 0.65 + Math.min(1, closeness * 1.6) * 0.35;
  if (ratio < 0.18) ratio = 0;
  if (authorities.length) {
    const cited = authorities.filter((a) => authorityCited(answerLower, a)).length / authorities.length;
    ratio = Math.min(1, ratio * 0.65 + cited * 0.5);
  }
  return ratio;
}

function sectionFeedback(awarded: number, marks: number, label: string, missed: string[]): string {
  const ratio = marks ? awarded / marks : 0;
  const lead =
    ratio >= 0.85 ? "Strong. You covered this well."
      : ratio >= 0.5 ? "Partly covered."
        : ratio > 0 ? "Thin on " + label.toLowerCase() + "."
          : "Missing: this part of the answer earned no marks.";
  return missed.length ? lead + " Still to address: " + missed.join("; ") + "." : lead;
}

function summaryFor(percentage: number): string {
  if (percentage >= 70) return "Excellent answer. It tracks the marking scheme closely and is well supported.";
  if (percentage >= 55) return "Good answer. Tighten the weaker sections below to reach a distinction.";
  if (percentage >= 45) return "Pass. The structure is there but key law or application points are missing.";
  return "Below the pass mark. Revisit the issues, the governing law and how it applies to these facts.";
}

export function gradeProblemAnswer(scheme: ProblemMarkingScheme, answer: string): GradeResult {
  const answerLower = answer.toLowerCase();
  const list = tokens(answer);
  const answerTokens = new Set(list);
  const answerWindows = windows(list, 28);
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;

  const sections = scheme.sections.map((section) => {
    const points = section.points.map((p) => {
      const authorities = p.authorities ?? [];
      let ratio: number;
      if (section.key === "presentation") {
        const signposts = ["issue", "rule", "law", "apply", "application", "conclusion", "conclude", "advise", "therefore", "held"].filter((w) => answerLower.includes(w)).length;
        const paragraphs = answer.split(/\n\s*\n/).filter((x) => x.trim()).length;
        ratio = (wordCount >= 250 ? 0.4 : wordCount >= 120 ? 0.25 : 0.1) + (signposts >= 4 ? 0.4 : signposts >= 2 ? 0.25 : 0) + (paragraphs >= 3 ? 0.2 : 0);
      } else {
        ratio = scorePoint(p.point, authorities, answerTokens, answerWindows, answerLower);
      }
      return { point: p.point, authorities, marks: p.marks, awarded: half(clamp(p.marks * ratio, 0, p.marks)) };
    });
    const awarded = half(points.reduce((sum, p) => sum + p.awarded, 0));
    const missed = points.filter((p) => p.awarded < p.marks / 2).map((p) => p.point);
    return { key: section.key, label: section.label, marks: section.marks, awarded, feedback: sectionFeedback(awarded, section.marks, section.label, missed.slice(0, 3)), points };
  });

  const total = scheme.total || sections.reduce((sum, s) => sum + s.marks, 0);
  const score = half(sections.reduce((sum, s) => sum + s.awarded, 0));
  const percentage = total ? Math.round((score / total) * 100) : 0;
  return { score, total, percentage, sections, gradedBy: "algorithm", summary: summaryFor(percentage) };
}

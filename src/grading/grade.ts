import { CRITICAL_CAP, GRADE_BANDS, RUBRICS, SCALE, type ContentType } from "./rubrics.js";

export interface CriterionScore {
  criterion: string;
  score: number | null; // 0-4, or null for n/a
  notes?: string;
}

export interface GradeResult {
  contentType: ContentType;
  title?: string;
  score: number;
  grade: string;
  label: string;
  meetsStandard: boolean;
  capped: boolean;
  breakdown: { criterion: string; name: string; weight: number; effectiveWeight: number; score: number | null; points: number; notes?: string }[];
  criticalViolations: string[];
  topFixes: string[];
  report: string;
}

export function gradeContent(input: {
  contentType: ContentType;
  scores: CriterionScore[];
  criticalViolations?: string[];
  title?: string;
}): GradeResult {
  const rubric = RUBRICS[input.contentType];
  const byId = new Map(input.scores.map((s) => [s.criterion, s]));
  const unknown = input.scores.filter((s) => !rubric.criteria.some((c) => c.id === s.criterion)).map((s) => s.criterion);
  if (unknown.length) throw new Error(`Unknown criteria for ${input.contentType}: ${unknown.join(", ")}. Valid: ${rubric.criteria.map((c) => c.id).join(", ")}`);
  const missing = rubric.criteria.filter((c) => !byId.has(c.id)).map((c) => c.id);
  if (missing.length) throw new Error(`Missing scores for: ${missing.join(", ")}. Score every criterion 0-4, or null if it does not apply.`);
  for (const s of input.scores) {
    if (s.score !== null && (s.score < 0 || s.score > 4)) throw new Error(`Score for ${s.criterion} must be 0-4 or null.`);
  }

  const applicable = rubric.criteria.filter((c) => byId.get(c.id)!.score !== null);
  if (!applicable.length) throw new Error("At least one criterion must be scored.");
  const totalWeight = applicable.reduce((s, c) => s + c.weight, 0);

  const breakdown = rubric.criteria.map((c) => {
    const s = byId.get(c.id)!;
    const effectiveWeight = s.score === null ? 0 : (c.weight / totalWeight) * 100;
    const points = s.score === null ? 0 : (s.score / 4) * effectiveWeight;
    return { criterion: c.id, name: c.name, weight: c.weight, effectiveWeight: round(effectiveWeight), score: s.score, points: round(points), notes: s.notes };
  });

  let score = round(breakdown.reduce((s, b) => s + b.points, 0));
  const violations = input.criticalViolations ?? [];
  const capped = violations.length > 0 && score > CRITICAL_CAP;
  if (capped) score = CRITICAL_CAP;
  const band = GRADE_BANDS.find((b) => score >= b.min)!;

  const topFixes = breakdown
    .filter((b) => b.score !== null && b.score < 4)
    .sort((a, b) => (b.effectiveWeight * (4 - (b.score ?? 4))) - (a.effectiveWeight * (4 - (a.score ?? 4))))
    .slice(0, 3)
    .map((b) => `${b.name} (${b.score}/4, worth up to ${round(b.effectiveWeight - b.points)} more points)${b.notes ? `: ${b.notes}` : ""}`);

  const result: Omit<GradeResult, "report"> = {
    contentType: input.contentType,
    title: input.title,
    score,
    grade: band.grade,
    label: band.label,
    meetsStandard: score >= 80 && violations.length === 0,
    capped,
    breakdown,
    criticalViolations: violations,
    topFixes: violations.map((v) => `Fix critical violation: ${v}`).concat(topFixes),
  };
  return { ...result, report: renderReport(result) };
}

function round(n: number) {
  return Math.round(n * 10) / 10;
}

function renderReport(r: Omit<GradeResult, "report">): string {
  const lines = [
    `# WSU brand evaluation${r.title ? `: ${r.title}` : ""}`,
    "",
    `**Score: ${r.score}/100 (${r.grade}) — ${r.label}**`,
    `Content type: ${r.contentType}${r.capped ? ` · capped at ${CRITICAL_CAP} because of critical violations` : ""}`,
    "",
  ];
  if (r.criticalViolations.length) {
    lines.push("## Critical violations", ...r.criticalViolations.map((v) => `- ${v}`), "");
  }
  lines.push("## Breakdown", "", "| Criterion | Weight | Score | Points | Notes |", "| --- | --- | --- | --- | --- |");
  for (const b of r.breakdown) {
    lines.push(`| ${b.name} | ${b.effectiveWeight}% | ${b.score === null ? "n/a" : `${b.score}/4`} | ${b.points} | ${(b.notes ?? "").replace(/\|/g, "/")} |`);
  }
  if (r.topFixes.length) lines.push("", "## Top fixes", ...r.topFixes.map((f, i) => `${i + 1}. ${f}`));
  lines.push("", `_Scale: 4 ${SCALE[4].toLowerCase()}, 3 ${SCALE[3].toLowerCase()}, 2 ${SCALE[2].toLowerCase()}, 1 ${SCALE[1].toLowerCase()}, 0 ${SCALE[0].toLowerCase()}._`);
  return lines.join("\n");
}

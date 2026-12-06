import { TYPOGRAPHY } from "../data/brand.js";
import type { Campaign } from "../data/campaigns.js";
import { nearestBrandColor, parseHex, toHex } from "../color.js";

export type Severity = "info" | "warning" | "critical";

export interface Finding {
  criterion: string;
  severity: Severity;
  message: string;
}

const PILLAR_KEYWORDS: Record<string, string[]> = {
  "Student success and faculty excellence": ["student", "students", "faculty", "graduate", "graduates", "degree", "teach", "learning", "career", "success", "scholar", "alumni"],
  "Vibrant, community-connected institution": ["community", "communities", "detroit", "neighborhood", "neighborhoods", "city", "michigan", "partner", "together", "public good"],
  "Research, entrepreneurship and innovation": ["research", "discovery", "discoveries", "innovation", "innovate", "entrepreneur", "entrepreneurship", "startup", "breakthrough", "science", "lab"],
};

const VALUE_KEYWORDS = ["collaborat", "integrity", "innovat", "excellen", "divers", "inclusi", "communit", "leader"];
const WHY_KEYWORDS = ["knowledge", "health", "prosperity"];
const KEY_MESSAGE_KEYWORDS = ["opportunity", "opportunities", "engine"];
const CTA_VERBS = ["join", "apply", "visit", "learn", "discover", "start", "explore", "register", "give", "support", "connect", "enroll", "schedule", "contact", "find", "see", "watch", "read", "attend", "rsvp", "donate", "build", "become", "get"];

const APPROVED_FONTS = TYPOGRAPHY.typefaces.map((t) => t.family.toLowerCase());
const COMMON_FONTS = ["arial", "helvetica", "times new roman", "times", "georgia", "verdana", "comic sans", "roboto", "open sans", "montserrat", "futura", "garamond", "gotham", "proxima nova", "poppins", "inter", "trebuchet", "papyrus", "impact"];

function sentences(text: string): string[] {
  return text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
}

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const m = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, m ? m.length : 1);
}

export interface TextAnalysis {
  stats: { words: number; sentences: number; avgSentenceLength: number; readingEase: number; readingLevel: string };
  pillars: { pillar: string; matches: string[] }[];
  valuesMentioned: string[];
  whyMentioned: string[];
  keyMessageSignals: string[];
  callToAction: { found: boolean; candidates: string[] };
  campaign?: { id: string; name: string; themesUsed: string[]; themesMissing: string[]; ctaUsed: boolean };
  findings: Finding[];
  suggestedScores: Record<string, { score: number; reason: string }>;
}

export function analyzeText(text: string, campaign?: Campaign): TextAnalysis {
  const findings: Finding[] = [];
  const lower = text.toLowerCase();
  const words = text.match(/[A-Za-z']+/g) ?? [];
  const sents = sentences(text);
  const wordCount = words.length;
  const sentenceCount = Math.max(1, sents.length);
  const syl = words.reduce((s, w) => s + syllables(w), 0);
  const avg = wordCount / sentenceCount;
  const ease = wordCount ? 206.835 - 1.015 * avg - 84.6 * (syl / wordCount) : 0;
  const level = ease >= 70 ? "easy" : ease >= 50 ? "moderate" : ease >= 30 ? "difficult" : "very difficult";

  // Naming
  const wsu = text.match(/\bWSU\b/g)?.length ?? 0;
  const mentionsName = /wayne state/i.test(text);
  if (wsu) {
    findings.push({
      criterion: "naming",
      severity: mentionsName ? "info" : "warning",
      message: mentionsName
        ? `"WSU" appears ${wsu} time(s). Prefer "Wayne State" in running copy, and never use acronyms in official lockups or titles.`
        : `"WSU" appears ${wsu} time(s) but "Wayne State" never does. Use the full name at least on first reference.`,
    });
  }
  if (!mentionsName && !wsu && wordCount > 25) {
    findings.push({ criterion: "naming", severity: "info", message: "The university is never named. That's fine for in-context copy, but consider naming Wayne State." });
  }
  if (/\bWayne State College\b|\bWayne University\b/i.test(text)) {
    findings.push({ criterion: "naming", severity: "warning", message: "Incorrect university name. Use \"Wayne State University\" or \"Wayne State\"." });
  }
  const abbr = text.match(/\b(Dept|Univ|Coll|Ctr|Inst|Admin|Assoc)\b\.?/);
  if (abbr) findings.push({ criterion: "naming", severity: "warning", message: `Abbreviation "${abbr[0]}" found. Write unit names in full.` });
  const unitAcronym = text.match(/\b(?:College|School|Department|Office|Center|Institute) of [A-Za-z ]+\(([A-Z]{2,6})\)/);
  if (unitAcronym) findings.push({ criterion: "naming", severity: "info", message: `Unit acronym "${unitAcronym[1]}" introduced. Acronyms are fine in body copy and social icons but never in official logo lockups.` });

  // Voice signals
  const pillars = Object.entries(PILLAR_KEYWORDS).map(([pillar, kws]) => ({
    pillar,
    matches: kws.filter((k) => new RegExp(`\\b${k}`, "i").test(text)),
  }));
  const pillarHits = pillars.filter((p) => p.matches.length > 0).length;
  const valuesMentioned = VALUE_KEYWORDS.filter((v) => lower.includes(v));
  const whyMentioned = WHY_KEYWORDS.filter((w) => lower.includes(w));
  const keyMessageSignals = KEY_MESSAGE_KEYWORDS.filter((k) => new RegExp(`\\b${k}\\b`, "i").test(text));
  if (pillarHits === 0) findings.push({ criterion: "pillars", severity: "warning", message: "No clear connection to any of the three brand pillars." });
  if (wordCount > 40 && !keyMessageSignals.length) {
    findings.push({ criterion: "voice", severity: "info", message: "No language about opportunity. Consider tying back to the key message: Wayne State is an engine of opportunity." });
  }

  // Readability
  if (avg > 25) findings.push({ criterion: "clarity", severity: "warning", message: `Average sentence length is ${avg.toFixed(1)} words. Aim for under 20.` });
  if (wordCount > 30 && ease < 30) findings.push({ criterion: "clarity", severity: "warning", message: `Reading ease ${ease.toFixed(0)} (very difficult). Shorten sentences and use simpler words.` });
  const exclaims = text.match(/!/g)?.length ?? 0;
  if (exclaims > 2) findings.push({ criterion: "voice", severity: "info", message: `${exclaims} exclamation points. The institutional voice is confident, not breathless.` });
  const caps = words.filter((w) => w.length > 3 && w === w.toUpperCase() && w !== "WSU");
  if (caps.length > 3) findings.push({ criterion: "voice", severity: "info", message: "Several words in all caps. Avoid shouting in body copy." });

  // Call to action
  const ctaCandidates = sents.filter((s) => {
    const first = s.replace(/^[^A-Za-z]+/, "").split(/\s+/)[0]?.toLowerCase();
    return CTA_VERBS.includes(first) || /https?:\/\/|\bwayne\.edu\b/i.test(s);
  });
  if (!ctaCandidates.length) findings.push({ criterion: "cta", severity: "warning", message: "No clear call to action found." });

  // Design specs mentioned in text
  for (const hex of text.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) ?? []) {
    const rgb = parseHex(hex)!;
    const { color, distance } = nearestBrandColor(rgb);
    if (distance > 0) findings.push({ criterion: "color", severity: "warning", message: `${toHex(rgb)} is not a brand color; nearest is ${color.name} (${color.hex}).` });
  }
  for (const f of COMMON_FONTS) {
    if (new RegExp(`\\b${f}\\b`, "i").test(text) && !APPROVED_FONTS.includes(f)) {
      findings.push({ criterion: "typography", severity: "warning", message: `"${f}" is not an approved typeface. Use Stratium 1 Black for headlines and Lato for body copy.` });
    }
  }
  if (/gold (text|type|copy|font|lettering) on (a )?green/i.test(text)) {
    findings.push({ criterion: "contrast", severity: "critical", message: "Gold type on green is not allowed. Use white on green." });
  }

  // Campaign
  let campaignResult: TextAnalysis["campaign"];
  if (campaign) {
    const themesUsed = campaign.themes.filter((t) => t.toLowerCase().split(/\s+/).some((w) => w.length > 3 && lower.includes(w)));
    const STOP = new Set(["the", "and", "our", "you", "with", "for", "your", "starts"]);
    const ctaWords = campaign.cta.toLowerCase().replace(/[^a-z ]/g, "").split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w));
    const ctaUsed = ctaWords.length > 0 && ctaWords.filter((w) => lower.includes(w)).length / ctaWords.length >= 0.6;
    const nameUsed = lower.includes(campaign.name.toLowerCase().replace(/\.$/, ""));
    campaignResult = { id: campaign.id, name: campaign.name, themesUsed, themesMissing: campaign.themes.filter((t) => !themesUsed.includes(t)), ctaUsed };
    if (!themesUsed.length && !nameUsed) findings.push({ criterion: "campaign", severity: "warning", message: `None of the "${campaign.name}" themes (${campaign.themes.join(", ")}) come through.` });
    if (!ctaUsed) findings.push({ criterion: "campaign", severity: "info", message: `Campaign CTA not used: "${campaign.cta}".` });
  }

  // Suggested scores for the mechanical criteria (the evaluator has the final say).
  const suggested: TextAnalysis["suggestedScores"] = {};
  const namingIssues = findings.filter((f) => f.criterion === "naming" && f.severity !== "info").length;
  suggested.naming = { score: Math.max(0, 4 - namingIssues), reason: namingIssues ? `${namingIssues} naming issue(s)` : "No naming issues detected" };
  suggested.cta = ctaCandidates.length
    ? { score: campaign && campaignResult?.ctaUsed ? 4 : 3, reason: "Call to action present" }
    : { score: 1, reason: "No call to action detected" };
  suggested.pillars = {
    score: Math.min(4, pillarHits + (valuesMentioned.length || whyMentioned.length ? 1 : 0) + (pillarHits ? 1 : 0)),
    reason: `${pillarHits} pillar(s), ${valuesMentioned.length + whyMentioned.length} value/why signal(s)`,
  };
  const clarityIssues = findings.filter((f) => f.criterion === "clarity").length;
  suggested.clarity = { score: Math.max(1, 4 - clarityIssues), reason: `Reading ease ${ease.toFixed(0)} (${level}), ${avg.toFixed(1)} words per sentence` };
  if (campaign && campaignResult) {
    const share = campaign.themes.length ? campaignResult.themesUsed.length / campaign.themes.length : 0;
    suggested.campaign = { score: Math.min(4, Math.round(share * 3) + (campaignResult.ctaUsed ? 1 : 0)), reason: `${campaignResult.themesUsed.length}/${campaign.themes.length} themes, CTA ${campaignResult.ctaUsed ? "used" : "not used"}` };
  }

  return {
    stats: { words: wordCount, sentences: sents.length, avgSentenceLength: Math.round(avg * 10) / 10, readingEase: Math.round(ease), readingLevel: level },
    pillars,
    valuesMentioned,
    whyMentioned,
    keyMessageSignals,
    callToAction: { found: ctaCandidates.length > 0, candidates: ctaCandidates.slice(0, 3) },
    campaign: campaignResult,
    findings,
    suggestedScores: suggested,
  };
}

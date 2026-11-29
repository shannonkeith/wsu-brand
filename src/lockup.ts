export interface LockupInput {
  unitName: string;
  parentUnit?: string;
  includeUniversityLine?: boolean;
  format?: "stacked" | "horizontal" | "one-line";
}

export interface LockupResult {
  valid: boolean;
  problems: string[];
  lines: { text: string; style: string }[];
  format: string;
  notes: string[];
}

const ABBREVIATIONS = /\b(dept|univ|coll|sch|ctr|ctrs|inst|admin|svcs?|assoc|intl|natl|grad|undergrad)\b\.?|&/i;
const SMALL_WORDS = new Set(["OF", "AND", "THE", "FOR", "IN", "ON", "AT", "TO", "A"]);

/** Return the first acronym or abbreviation found in a unit name, if any. */
export function findAbbreviation(text: string): string | null {
  const abbr = text.match(ABBREVIATIONS);
  if (abbr) return abbr[0];
  const words = text.split(/\s+/).map((w) => w.replace(/[^A-Za-z]/g, "")).filter(Boolean);
  const allCaps = text === text.toUpperCase();
  for (const w of words) {
    if (SMALL_WORDS.has(w.toUpperCase())) continue;
    // In mixed-case input, any all-caps word of 2-6 letters is an acronym (CLAS, COE, STEM).
    if (!allCaps && w.length >= 2 && w.length <= 6 && w === w.toUpperCase()) return w;
  }
  // An all-caps single short word ("COE") is an acronym too.
  if (allCaps && words.length === 1 && words[0].length <= 6) return words[0];
  return null;
}

/** Plan a school/college/department lockup following pages 12-15 of the guide. */
export function planLockup(input: LockupInput): LockupResult {
  const problems: string[] = [];
  const notes: string[] = [];
  const unit = input.unitName.trim();
  const parent = input.parentUnit?.trim();

  for (const [label, value] of [["unitName", unit], ["parentUnit", parent]] as const) {
    if (!value) continue;
    const acr = findAbbreviation(value);
    if (acr) problems.push(`${label} contains "${acr}", which looks like an acronym or abbreviation. Official lockups must use the full name, never abbreviations or acronyms.`);
    if (/wayne state|\bwsu\b/i.test(value)) problems.push(`${label} should not include the university name; "Wayne State University" is added as the final line automatically.`);
  }
  if (!unit) problems.push("unitName is required.");

  const lines: { text: string; style: string }[] = [];
  if (unit) lines.push({ text: unit.toUpperCase(), style: "Lato Bold 12 pt" });
  if (parent) lines.push({ text: parent.toUpperCase(), style: "Lato Medium 9 pt" });
  if (input.includeUniversityLine !== false) {
    lines.push({ text: "WAYNE STATE UNIVERSITY", style: "Lato Medium 9 pt" });
  } else {
    notes.push("Omitting \"Wayne State University\" is only acceptable in email headers and cover graphics for audiences that already know the university. Official lockups always end with it.");
  }

  // Rough width guidance: break long names onto extra lines.
  const format = input.format ?? "stacked";
  const maxChars = format === "horizontal" ? 24 : 32;
  const unitLines = unit.length > maxChars ? Math.ceil(unit.length / maxChars) : 1;
  const total = unitLines + (lines.length - 1);
  if (unitLines > 1) notes.push(`"${unit}" is long; break it across ${unitLines} lines so the lockup stays within the maximum width (${format === "horizontal" ? "three" : "four"} shield widths).`);
  if (total > 4) problems.push(`This lockup needs about ${total} lines; the guide allows at most four.`);

  notes.push(
    "Separate the text from the shield with a 1 pt Wayne State green rule and keep line spacing equal.",
    "Build the final file from the official templates in the Digital Asset Management Library (waynestate.photoshelter.com); do not recreate the shield.",
  );

  return { valid: problems.length === 0, problems, lines, format, notes };
}

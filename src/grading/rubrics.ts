// Scoring rubrics for grading content against the Wayne State Identity Style
// Guide (February 2026). Each criterion is scored 0-4 by the evaluator:
//   4 = fully meets the standard, 3 = minor issues, 2 = noticeable issues,
//   1 = largely misses, 0 = violates or absent. "n/a" drops the criterion and
//   its weight is redistributed.

export type ContentType = "text" | "photo" | "design" | "web" | "social-icon";

export interface Criterion {
  id: string;
  name: string;
  weight: number;
  lookFor: string[];
  guideRef: string;
}

export interface Rubric {
  contentType: ContentType;
  description: string;
  criteria: Criterion[];
  criticalViolations: string[];
}

export const SCALE = {
  4: "Fully meets the standard",
  3: "Meets it with minor issues",
  2: "Noticeable issues; needs revision",
  1: "Largely misses the standard",
  0: "Violates the standard or is missing",
} as const;

export const GRADE_BANDS = [
  { min: 90, grade: "A", label: "Meets WSU standards" },
  { min: 80, grade: "B", label: "Meets standards with minor fixes" },
  { min: 70, grade: "C", label: "Needs revision" },
  { min: 60, grade: "D", label: "Significant revision needed" },
  { min: 0, grade: "F", label: "Does not meet WSU standards" },
] as const;

/** Any critical violation caps the final score at this value. */
export const CRITICAL_CAP = 59;

const LOGO_CRITICAL = [
  "Primary mark or shield is altered, distorted, recolored, recreated, patterned or has a transparent W in the full-color version",
  "Wordmark used on its own as a logo, or elements added to the primary mark",
  "University seal used outside official Board of Governors or Office of the President materials",
  "Acronym or abbreviation inside an official logo lockup",
  "Reversed (white) logo placed on gold",
];

export const RUBRICS: Record<ContentType, Rubric> = {
  text: {
    contentType: "text",
    description: "Written copy: headlines, articles, emails, social posts, web copy, scripts.",
    criteria: [
      {
        id: "voice",
        name: "Brand voice and key message",
        weight: 25,
        lookFor: [
          "Reads as one clear, confident institutional voice",
          "Supports the key message: Wayne State is an engine of opportunity",
          "Honors Wayne State's history while looking ahead to impact and growth",
        ],
        guideRef: "Introduction and voice, p. 3; Brand house, p. 4",
      },
      {
        id: "pillars",
        name: "Brand pillars and values",
        weight: 20,
        lookFor: [
          "Connects to at least one pillar: student success and faculty excellence; vibrant, community-connected institution; research, entrepreneurship and innovation",
          "Reflects the why (knowledge, health and prosperity) and values such as collaboration, integrity, innovation, excellence, community, leadership",
        ],
        guideRef: "Brand house, p. 4",
      },
      {
        id: "clarity",
        name: "Clarity and audience fit",
        weight: 15,
        lookFor: ["Plain, readable sentences", "Clear purpose for the intended audience", "No jargon without explanation"],
        guideRef: "Introduction and voice, p. 3",
      },
      {
        id: "naming",
        name: "Naming and terminology",
        weight: 15,
        lookFor: [
          "Uses \"Wayne State University\" or \"Wayne State\" rather than an unexplained acronym",
          "Unit names written in full, with no abbreviations",
          "Community referred to consistently (e.g. Warriors)",
        ],
        guideRef: "Schools and colleges, p. 13",
      },
      {
        id: "campaign",
        name: "Campaign alignment",
        weight: 10,
        lookFor: ["Uses the chosen campaign's themes, language and call to action", "Score n/a when no campaign applies"],
        guideRef: "Campaign platforms (local campaign file)",
      },
      {
        id: "cta",
        name: "Call to action",
        weight: 15,
        lookFor: ["A clear next step for the reader", "Action-oriented, matches the campaign CTA when one applies"],
        guideRef: "Campaign platforms",
      },
    ],
    criticalViolations: [
      "Content contradicts university values or misrepresents Wayne State",
      "Acronym used in place of the university name in an official headline or title",
    ],
  },
  photo: {
    contentType: "photo",
    description: "Photography for marketing, web, social and print.",
    criteria: [
      {
        id: "active",
        name: "Active",
        weight: 30,
        lookFor: ["People in action, not posed", "Movement and a sense of dynamism", "Viewer feels caught up in the moment"],
        guideRef: "Photography, p. 19",
      },
      {
        id: "connected",
        name: "Connected",
        weight: 25,
        lookFor: ["Pairs or small groups preferred over single individuals", "People working, learning or playing together"],
        guideRef: "Photography, p. 19",
      },
      {
        id: "authentic",
        name: "Authentic",
        weight: 30,
        lookFor: ["Real Wayne State community and settings", "Shows a university serious about helping its community, city and world", "Not generic stock"],
        guideRef: "Photography, p. 19",
      },
      {
        id: "technical",
        name: "Technical quality",
        weight: 15,
        lookFor: ["In focus, well exposed, high enough resolution for the use", "Room for a logo or text with 4.5:1 contrast if needed"],
        guideRef: "Primary mark reversed examples, p. 7",
      },
    ],
    criticalViolations: ["Logo or shield in the photo is altered or placed on a cluttered, low-contrast area"],
  },
  design: {
    contentType: "design",
    description: "Graphics, flyers, print pieces, presentations, merchandise and signage.",
    criteria: [
      {
        id: "logo",
        name: "Logo usage",
        weight: 25,
        lookFor: [
          "Official primary mark or approved lockup from the asset library, unaltered",
          "Correct version for the background (reversed on green/dark, never on gold)",
          "Shield at least 1/4 inch; clear zone respected",
          "Shield alone only for internal audiences",
        ],
        guideRef: "Primary mark pp. 5-8; Shield pp. 9-10; Logo usage p. 12",
      },
      {
        id: "color",
        name: "Brand colors",
        weight: 20,
        lookFor: ["Green #0C5449 and gold #FFCC33 clearly present", "Tints only from the approved palette", "Black and white mainly for body copy", "Metallics only for VIP pieces"],
        guideRef: "Colors, p. 16",
      },
      {
        id: "typography",
        name: "Typography",
        weight: 20,
        lookFor: ["Stratium 1 Black headlines", "Lato body copy (Calibri if non-Adobe)", "Avenir only for supporting text", "No off-brand fonts"],
        guideRef: "Typography, pp. 17-18",
      },
      {
        id: "contrast",
        name: "Contrast and legibility",
        weight: 15,
        lookFor: ["At least 4.5:1 behind logos and text", "No gold type on green", "Text readable at final size"],
        guideRef: "Colors p. 16; Merchandise p. 27; Digital p. 22",
      },
      {
        id: "layout",
        name: "Layout and placement",
        weight: 10,
        lookFor: ["Copy left of or centered above the shield, never directly below or to the right", "Uncluttered, clear hierarchy"],
        guideRef: "Merchandise, pp. 26-28",
      },
      {
        id: "copy",
        name: "Copy and voice",
        weight: 10,
        lookFor: ["Any copy follows the text standards (voice, pillars, naming)"],
        guideRef: "Introduction and voice, p. 3",
      },
    ],
    criticalViolations: LOGO_CRITICAL.concat(["Gold type on a green background used for primary copy"]),
  },
  web: {
    contentType: "web",
    description: "Websites, landing pages and web screenshots.",
    criteria: [
      {
        id: "shield-header",
        name: "Shield in global header",
        weight: 25,
        lookFor: ["Wayne State shield is the primary element in the global header", "Alt text \"Wayne State University\"", "Links to wayne.edu", "Shield used as favicon"],
        guideRef: "Digital identity, pp. 20-22",
      },
      {
        id: "logo-quality",
        name: "Logo quality and size",
        weight: 10,
        lookFor: ["SVG or high-quality image, no pixelation", "At least 24 px tall on desktop and mobile"],
        guideRef: "Digital identity, p. 21",
      },
      {
        id: "wordmark",
        name: "Single wordmark",
        weight: 10,
        lookFor: ["Only one wordmark used as a design element per page", "Secondary mark links as a whole to the unit homepage"],
        guideRef: "Digital identity, pp. 20, 22",
      },
      {
        id: "contrast",
        name: "Contrast and accessibility",
        weight: 20,
        lookFor: ["4.5:1 contrast behind the logo and for text", "No gold text on green"],
        guideRef: "Digital identity, p. 22",
      },
      {
        id: "color",
        name: "Brand colors",
        weight: 15,
        lookFor: ["Green and gold lead the palette", "Only approved tints"],
        guideRef: "Colors, p. 16",
      },
      {
        id: "typography",
        name: "Typography",
        weight: 10,
        lookFor: ["Lato for body text; Stratium or Lato headings"],
        guideRef: "Typography, p. 17",
      },
      {
        id: "copy",
        name: "Copy and voice",
        weight: 10,
        lookFor: ["Page copy follows the text standards"],
        guideRef: "Introduction and voice, p. 3",
      },
    ],
    criticalViolations: LOGO_CRITICAL.concat(["Shield missing from the global header"]),
  },
  "social-icon": {
    contentType: "social-icon",
    description: "Social media profile icons and square avatars.",
    criteria: [
      {
        id: "shield-size",
        name: "Shield size and centering",
        weight: 35,
        lookFor: ["W shield is 70% of the width/height of the square", "Key content centered so it survives a circle crop"],
        guideRef: "Social media, pp. 23-24",
      },
      {
        id: "text",
        name: "Text",
        weight: 25,
        lookFor: ["Main university channels: shield only", "Units: one or two lines of Lato Bold 14 pt; acronyms allowed", "No wordmark, signature or hierarchy levels"],
        guideRef: "Social media profile icons, p. 24",
      },
      {
        id: "color",
        name: "Colors and contrast",
        weight: 25,
        lookFor: ["Brand green/gold/white", "4.5:1 contrast", "Shield not on gold unless the stroke version"],
        guideRef: "Colors p. 16; Shield p. 10",
      },
      {
        id: "simplicity",
        name: "Simplicity",
        weight: 15,
        lookFor: ["Simple and uncluttered", "Shield not placed on top of objects"],
        guideRef: "Social media profile icons, p. 24",
      },
    ],
    criticalViolations: LOGO_CRITICAL.filter((v) => !v.startsWith("Acronym")),
  },
};

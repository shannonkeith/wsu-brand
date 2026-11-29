// Wayne State University identity standards, transcribed from the
// "Identity Style Guide" published February 2026 by University
// Communications and Marketing. Page numbers refer to that PDF.

export const SOURCE = {
  title: "Wayne State University Identity Style Guide",
  published: "February 2026",
  assetLibrary: "https://waynestate.photoshelter.com",
  resources: "https://universityrelations.wayne.edu/ucam",
  contact: {
    office: "University Communications and Marketing",
    email: "marketing@wayne.edu",
    phone: "313-577-8155",
  },
} as const;

export const BRAND_HOUSE = {
  keyMessage: "Wayne State is an engine of opportunity.",
  pillars: [
    "Student success and faculty excellence",
    "Vibrant, community-connected institution",
    "Research, entrepreneurship and innovation",
  ],
  why: "Knowledge, health and prosperity for our students, neighborhoods and state.",
  values: [
    "Collaboration",
    "Integrity",
    "Innovation",
    "Excellence",
    "Diversity and inclusion",
    "Community",
    "Leadership",
  ],
  positioning:
    "Since 1868, Wayne State University has been defined by academic excellence, discovery and a deep commitment to the public good. As Michigan's premier urban research institution, our work reaches far beyond campus to shape lives, advance knowledge and strengthen the communities we serve.",
  voice: [
    "One clear, consistent voice that reflects our values, our ambition and our responsibility as a leading academic institution.",
    "Honor Wayne State's history while positioning the university for continued impact and growth.",
    "Every message should reflect who we are, what we stand for and why we continue to rise.",
  ],
  page: 3,
} as const;

export type ColorRole = "primary" | "neutral" | "tint" | "vip";

export interface BrandColor {
  id: string;
  name: string;
  role: ColorRole;
  hex: string | null;
  rgb?: [number, number, number];
  cmyk?: [number, number, number, number];
  pantone?: string;
  notes?: string;
}

// Page 16. Note: the guide prints Medium Gold's and Light Gold's hex values
// swapped relative to their RGB/CMYK values. The hex values below follow the
// printed swatches (Medium Gold is the deeper of the two), with RGB derived
// from the hex so the two always agree.
export const COLORS: BrandColor[] = [
  {
    id: "green",
    name: "Green",
    role: "primary",
    hex: "#0C5449",
    rgb: [12, 84, 73],
    cmyk: [92, 42, 68, 48],
    pantone: "PMS 561 C",
    notes: "Primary brand color.",
  },
  {
    id: "gold",
    name: "Gold",
    role: "primary",
    hex: "#FFCC33",
    rgb: [255, 204, 51],
    cmyk: [0, 22, 84, 0],
    pantone: "PMS 1225 C",
    notes: "Primary brand color.",
  },
  {
    id: "black",
    name: "Black",
    role: "neutral",
    hex: "#000000",
    pantone: "Pantone Black C",
    notes: "Used mainly for body copy.",
  },
  {
    id: "white",
    name: "White",
    role: "neutral",
    hex: "#FFFFFF",
    pantone: "PMS 7436 C",
    notes: "Used mainly for body copy and reversed marks.",
  },
  { id: "medium-green", name: "Medium Green", role: "tint", hex: "#28685D", rgb: [40, 104, 93], cmyk: [84, 39, 63, 23] },
  { id: "light-green", name: "Light Green", role: "tint", hex: "#4A8075", rgb: [74, 128, 117], cmyk: [73, 33, 55, 11] },
  { id: "medium-gold", name: "Medium Gold", role: "tint", hex: "#FFD55D", rgb: [255, 213, 93], cmyk: [1, 15, 75, 0] },
  { id: "light-gold", name: "Light Gold", role: "tint", hex: "#FEE4A2", rgb: [254, 228, 162], cmyk: [2, 8, 43, 0] },
  {
    id: "metallic-gold",
    name: "Metallic Gold",
    role: "vip",
    hex: null,
    pantone: "PMS 871 C",
    notes: "Metallic ink. Only for VIP audiences (Office of the President, donors, Board of Governors, government officials).",
  },
  {
    id: "metallic-silver",
    name: "Metallic Silver",
    role: "vip",
    hex: null,
    pantone: "PMS 877 C",
    notes: "Metallic ink. Only for VIP audiences (Office of the President, donors, Board of Governors, government officials).",
  },
];

export const COLOR_RULES = [
  "Wayne State's primary colors are green (PMS 561) and gold (PMS 1225). There is no required ratio, but materials should clearly reflect these colors.",
  "Black and white are used mainly for body copy.",
  "Metallic gold (PMS 871c) and silver (PMS 877c) may be used only for special projects aimed at VIP audiences, such as communications from the Office of the President, donors, the Board of Governors or government officials.",
  "Gold type on green backgrounds does not provide enough contrast to be easily read. Use white on green instead.",
  "Keep at least a 4.5:1 contrast ratio between a logo or wordmark and its background.",
];

export interface Typeface {
  family: string;
  weights: string[];
  role: string;
  notes?: string;
}

// Pages 17-18 and 29.
export const TYPOGRAPHY: { typefaces: Typeface[]; rules: string[] } = {
  typefaces: [
    {
      family: "Stratium 1",
      weights: ["Black"],
      role: "Headlines (primary hero typeface).",
    },
    {
      family: "Lato",
      weights: ["Light", "Regular", "Medium", "Bold"],
      role: "Body copy (primary). Required for all school, college, division, department, center and institute logo lockups, and for social media icons.",
      notes: "Included with Adobe software and web friendly.",
    },
    {
      family: "Avenir",
      weights: ["Regular", "Medium", "Black"],
      role: "Supporting typeface for secondary text and specific applications.",
    },
    {
      family: "Calibri",
      weights: ["Regular", "Bold"],
      role: "Alternative for non-Adobe users.",
    },
    {
      family: "Avenir Next",
      weights: ["Heavy Italic"],
      role: "Environmental signage only, for readability and boldness at large sizes.",
    },
    {
      family: "Stone",
      weights: [],
      role: "Legacy. Appears in existing official logos, which remain in use. Adobe no longer supports Stone, so do not use it for new supporting elements.",
    },
  ],
  rules: [
    "Use Stratium 1 Black for headlines and Lato Regular for body copy.",
    "Use Lato for all unit logo lockups and social media icons.",
    "Non-Adobe users may substitute Calibri.",
    "Never substitute the fonts inside the primary mark.",
  ],
};

export interface GuidelineSection {
  id: string;
  title: string;
  pages: string;
  rules: string[];
}

export const LOGO_SECTIONS: GuidelineSection[] = [
  {
    id: "primary-mark",
    title: "Primary mark",
    pages: "5-8",
    rules: [
      "The W shield lockup is the primary logo for external audiences. Do not change, recreate or modify it.",
      "Use the stacked logo for larger formats and the horizontal logo for tighter spaces.",
      "Keep a clear zone around the mark: 1/4 inch on the stacked and horizontal lockups (1/8 inch on the most compact lockup).",
      "Minimum size: the shield on the logo must be at least 1/4 inch tall.",
      "Reversed version is white only, for dark backgrounds such as Wayne State green. Do not use the reversed logo on gold.",
      "One-color versions may be Wayne State green or black. Any other one-color variation needs approval from University Communications and Marketing.",
      "Reversed logos over photos need at least 4.5:1 contrast between the lightest area of the logo and the lightest part of the background, and the background must not be cluttered.",
      "Do not reconfigure, distort, resize individual elements, add patterns, substitute fonts, or add any element after the mark.",
      "Do not scan or recreate the mark. Use only the digital files in the Digital Asset Management Library.",
      "The full-color mark always has a solid white W. Do not make the W transparent.",
      "Do not use the wordmark on its own as a logo. Use the primary mark in its entirety.",
    ],
  },
  {
    id: "shield",
    title: "Shield",
    pages: "9-10",
    rules: [
      "The full-color shield always has a solid white W.",
      "The one-color shield (green or black) has a transparent rule and W that show the background.",
      "The three-color shield is for wearable merchandise only.",
      "The shield alone may be used as a logo only on communications created solely for internal audiences.",
      "Leave enough space around the shield so it does not form an unofficial lockup with nearby text or graphics.",
      "Do not place the shield on gold unless you use the stroke version with a black or green rule around the outside edge.",
      "Do not distort, add patterns, add objects on or inside it, or use it as a letter in a word.",
      "Make sure a one-color shield has good contrast with its background; do not put it on a non-contrasting photo.",
      "Tone-on-tone logos are not part of the brand standard. They may appear only on commercially licensed apparel and products and other limited applications.",
    ],
  },
  {
    id: "seal",
    title: "University seal",
    pages: "11",
    rules: [
      "The seal is reserved for official documents and materials from the Board of Governors or the Office of the President.",
      "Permission to use it must be obtained through University Communications and Marketing.",
      "The seal may not be altered in any way.",
    ],
  },
  {
    id: "unit-lockups",
    title: "School, college, department and unit logos",
    pages: "12-15",
    rules: [
      "All units use the primary mark. A unit may add its name using the official lockup formats; templates are in the Digital Asset Management Library.",
      "Use the unit's full name. Do not use abbreviations or acronyms in any official logo lockup.",
      "\"Wayne State University\" must always be the final line.",
      "The primary unit name is set in Lato Bold 12 pt; the parent unit and \"Wayne State University\" in Lato Medium 9 pt.",
      "Lockups may run one to four lines, with equal spacing, separated from the shield by a 1 pt Wayne State green rule.",
      "Maximum width is four shield widths for the stacked logo and three for the horizontal logo. When text reaches the maximum, break to the next line.",
      "Logo graphics outside these standards may not be supported by University Communications and Marketing.",
    ],
  },
];

export const GUIDELINE_SECTIONS: GuidelineSection[] = [
  {
    id: "photography",
    title: "Photography",
    pages: "19",
    rules: [
      "Warrior Strong is about active photography: viewers should feel caught up in the moment and feel the power of our community at work.",
      "Active: show the Wayne State community in action and capture movement and dynamism whenever possible.",
      "Connected: prefer pairs and small groups over single individuals.",
      "Authentic: show a university that is serious about helping its community, city and world.",
    ],
  },
  {
    id: "web",
    title: "Websites",
    pages: "20-22",
    rules: [
      "The Wayne State shield must be the primary element on the page, within the global header.",
      "Use only one wordmark as a design element on any page.",
      "Display the shield as a high-quality image or SVG, without pixelation, at least 24 px tall on desktop and mobile.",
      "The shield must have the alt text \"Wayne State University\" and link to wayne.edu.",
      "If a secondary mark is shown, the entire mark links to the unit's homepage. Do not put multiple links in one graphic.",
      "All wayne.edu sites must use the Wayne State shield as their favicon.",
      "Keep at least a 4.5:1 contrast ratio behind the logo.",
    ],
  },
  {
    id: "email-and-covers",
    title: "Email headers and cover graphics",
    pages: "23",
    rules: [
      "The shield goes to the left of the school, college or division name.",
      "\"Wayne State University\" is not required when the audience already knows the university.",
      "Use three lines of text at most. Avoid logos.",
    ],
  },
  {
    id: "social",
    title: "Social media icons",
    pages: "23-24",
    rules: [
      "In square icon wordmarks, the W shield must be 70% of the width and height of the square.",
      "University main channels use the shield-only icon.",
      "Keep icons simple and centered: key content in the center circle, since profiles crop to circles and squares.",
      "Unit icons use the shield with one or two lines of Lato Bold 14 pt text. Acronyms are allowed here because of space limits.",
      "Do not use many words, levels of hierarchy, a department signature or the Wayne State wordmark in an icon.",
      "Do not place the shield on top of objects.",
    ],
  },
  {
    id: "merchandise",
    title: "Merchandise",
    pages: "25-28",
    rules: [
      "Follow the brand guidelines, fonts and colors on all merchandise.",
      "Place copy to the left of the shield or centered above it, with proper distance.",
      "Do not place copy directly under or directly to the right of the shield; that imitates the primary mark.",
      "Never add a department name to the primary mark. Use the department logo templates instead.",
      "In full-color logos and shields, the W must be solid white.",
      "Use white type on green, not gold type on green.",
    ],
  },
  {
    id: "environmental",
    title: "Environmental signage",
    pages: "29",
    rules: [
      "Large campus signage may need adaptations to the guidelines.",
      "Avenir Next Heavy Italic may be used for readability and boldness.",
    ],
  },
];

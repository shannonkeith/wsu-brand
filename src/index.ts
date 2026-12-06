#!/usr/bin/env node
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  BRAND_HOUSE,
  COLORS,
  COLOR_RULES,
  GUIDELINE_SECTIONS,
  LOGO_SECTIONS,
  SOURCE,
  TYPOGRAPHY,
} from "./data/brand.js";
import { loadCampaigns } from "./data/campaigns.js";
import { contrastRatio, nearestBrandColor, resolveColor, toHex } from "./color.js";
import { planLockup } from "./lockup.js";
import { RUBRICS, SCALE, GRADE_BANDS, CRITICAL_CAP, type ContentType } from "./grading/rubrics.js";
import { analyzeText } from "./grading/text.js";
import { analyzeImage, loadImage } from "./grading/image.js";
import { gradeContent } from "./grading/grade.js";

export const server = new McpServer({
  name: "wsu-brand",
  version: "0.3.0",
});

const json = (value: unknown) => ({
  content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});
const errorText = (text: string) => ({
  isError: true,
  content: [{ type: "text" as const, text }],
});

const ALL_SECTIONS = [...LOGO_SECTIONS, ...GUIDELINE_SECTIONS];

// ---------- Tools ----------

server.registerTool(
  "get_brand_overview",
  {
    title: "Brand overview",
    description:
      "Wayne State University's brand house: key message, brand pillars, 'why', values and voice principles. Use before writing any Wayne State copy.",
    inputSchema: {},
  },
  async () => json({ ...BRAND_HOUSE, source: SOURCE })
);

server.registerTool(
  "get_colors",
  {
    title: "Brand colors",
    description:
      "Wayne State brand palette with HEX, RGB, CMYK and Pantone values, plus color usage rules. Filter by role: primary, neutral, tint or vip.",
    inputSchema: {
      role: z.enum(["primary", "neutral", "tint", "vip"]).optional().describe("Only return colors with this role"),
    },
  },
  async ({ role }) =>
    json({
      colors: role ? COLORS.filter((c) => c.role === role) : COLORS,
      rules: COLOR_RULES,
    })
);

server.registerTool(
  "check_color_contrast",
  {
    title: "Check color contrast",
    description:
      "Check a text/logo color against a background for the brand's 4.5:1 minimum contrast (WCAG AA) and Wayne State-specific rules such as no gold type on green. Accepts hex values (#0C5449) or brand color names (green, gold, medium gold).",
    inputSchema: {
      foreground: z.string().describe("Text or logo color: hex or brand color name"),
      background: z.string().describe("Background color: hex or brand color name"),
    },
  },
  async ({ foreground, background }) => {
    const fg = resolveColor(foreground);
    const bg = resolveColor(background);
    if (!fg) return errorText(`Could not read foreground color "${foreground}". Use a hex value or a brand color name.`);
    if (!bg) return errorText(`Could not read background color "${background}". Use a hex value or a brand color name.`);
    const ratio = contrastRatio(fg.rgb, bg.rgb);
    const warnings: string[] = [];
    const isGold = (c?: { id: string }) => !!c && c.id.includes("gold");
    const isGreen = (c?: { id: string }) => !!c && c.id.includes("green");
    if (isGold(fg.brand) && isGreen(bg.brand)) {
      warnings.push("The guide does not allow gold type on green backgrounds because it is hard to read. Use white on green.");
    }
    if (isGold(bg.brand) && fg.brand?.id === "white") {
      warnings.push("Do not use the reversed (white) logo on gold.");
    }
    const passes = ratio >= 4.5 && warnings.length === 0;
    return json({
      foreground: { input: foreground, hex: toHex(fg.rgb), brandColor: fg.brand?.name ?? null },
      background: { input: background, hex: toHex(bg.rgb), brandColor: bg.brand?.name ?? null },
      contrastRatio: Math.round(ratio * 100) / 100,
      meetsMinimum: ratio >= 4.5,
      passes,
      warnings,
      rule: "Logos, wordmarks and text need at least 4.5:1 contrast with their background.",
    });
  }
);

server.registerTool(
  "match_brand_color",
  {
    title: "Match to brand color",
    description:
      "Find the closest Wayne State brand color to any hex value, to check whether a color is on-brand or suggest a replacement.",
    inputSchema: { hex: z.string().describe("Color to check, e.g. #0B5A4A") },
  },
  async ({ hex }) => {
    const c = resolveColor(hex);
    if (!c) return errorText(`"${hex}" is not a valid hex color.`);
    const { color, distance } = nearestBrandColor(c.rgb);
    return json({
      input: toHex(c.rgb),
      onBrand: distance === 0,
      nearest: color,
      distance: Math.round(distance * 10) / 10,
      note:
        distance === 0
          ? "Exact brand color."
          : distance < 20
            ? `Close to ${color.name}; use ${color.hex} exactly.`
            : `Not a brand color. The nearest is ${color.name} (${color.hex}).`,
    });
  }
);

server.registerTool(
  "get_typography",
  {
    title: "Typography",
    description: "Wayne State typefaces, where each one is used, and font substitution rules.",
    inputSchema: {},
  },
  async () => json(TYPOGRAPHY)
);

server.registerTool(
  "get_guidelines",
  {
    title: "Brand guidelines",
    description:
      "Rules from the Wayne State Identity Style Guide for one topic. Topics: primary-mark, shield, seal, unit-lockups, photography, web, email-and-covers, social, merchandise, environmental. Omit topic to list topics.",
    inputSchema: {
      topic: z
        .enum(ALL_SECTIONS.map((s) => s.id) as [string, ...string[]])
        .optional()
        .describe("Guideline topic"),
    },
  },
  async ({ topic }) => {
    if (!topic) {
      return json(ALL_SECTIONS.map(({ id, title, pages }) => ({ id, title, pages })));
    }
    const section = ALL_SECTIONS.find((s) => s.id === topic)!;
    return json({ ...section, assetLibrary: SOURCE.assetLibrary });
  }
);

server.registerTool(
  "search_guidelines",
  {
    title: "Search brand guidelines",
    description: "Search every rule in the Wayne State style guide for a word or phrase, e.g. 'gold', 'favicon', 'acronym'.",
    inputSchema: { query: z.string().min(2).describe("Word or phrase to look for") },
  },
  async ({ query }) => {
    const q = query.toLowerCase();
    const groups = [
      ...ALL_SECTIONS.map((s) => ({ topic: s.id, title: s.title, pages: s.pages, rules: s.rules })),
      { topic: "colors", title: "Colors", pages: "16", rules: COLOR_RULES },
      { topic: "typography", title: "Typography", pages: "17-18", rules: TYPOGRAPHY.rules },
    ];
    const matches = groups.flatMap((g) =>
      g.rules.filter((r) => r.toLowerCase().includes(q)).map((rule) => ({ topic: g.topic, title: g.title, pages: g.pages, rule }))
    );
    return json({ query, count: matches.length, matches });
  }
);

server.registerTool(
  "plan_unit_lockup",
  {
    title: "Plan a unit logo lockup",
    description:
      "Lay out the text lines, fonts and sizes for a school, college, department or office logo lockup, and flag problems such as acronyms or too many lines.",
    inputSchema: {
      unitName: z.string().describe("Full name of the unit, e.g. 'Academic Services'"),
      parentUnit: z.string().optional().describe("Parent school or college, e.g. 'College of Education'"),
      format: z.enum(["stacked", "horizontal", "one-line"]).optional(),
      includeUniversityLine: z
        .boolean()
        .optional()
        .describe("Defaults to true. Only false for email headers or covers whose audience already knows Wayne State."),
    },
  },
  async (input) => json(planLockup(input))
);

server.registerTool(
  "get_campaign",
  {
    title: "Campaign messaging",
    description:
      "Wayne State campaign platforms: narrative, themes and call to action. Omit id to list campaigns. Campaign copy is loaded from a local file that is not stored in the repository.",
    inputSchema: { id: z.string().optional().describe("Campaign id, e.g. 'forward'") },
  },
  async ({ id }) => {
    const { campaigns, source } = loadCampaigns();
    if (!source) {
      return errorText(
        "No campaign file found. In the Claude Desktop extension, choose a campaigns.json file in the extension's settings. Otherwise copy brand-data/campaigns.example.json to brand-data/campaigns.json (or set WSU_BRAND_CAMPAIGNS) and fill it in."
      );
    }
    if (!id) return json(campaigns.map(({ id, name, themes, cta, status, asOf }) => ({ id, name, themes, cta, status, asOf })));
    const found = campaigns.find((c) => c.id === id.toLowerCase());
    if (!found) return errorText(`No campaign "${id}". Available: ${campaigns.map((c) => c.id).join(", ")}`);
    return json(found);
  }
);


// ---------- Evaluation and grading ----------

const CONTENT_TYPES = ["text", "photo", "design", "web", "social-icon"] as const;

server.registerTool(
  "get_rubric",
  {
    title: "Get grading rubric",
    description:
      "Scoring rubric for grading content against WSU standards. Content types: text, photo, design (graphics, print, merchandise, slides), web, social-icon. Returns weighted criteria, what to look for, the 0-4 scale, grade bands and critical violations. Step 1 of an evaluation.",
    inputSchema: { contentType: z.enum(CONTENT_TYPES) },
  },
  async ({ contentType }) =>
    json({ ...RUBRICS[contentType], scale: SCALE, gradeBands: GRADE_BANDS, criticalCap: CRITICAL_CAP })
);

server.registerTool(
  "analyze_text",
  {
    title: "Analyze text against WSU standards",
    description:
      "Automatic checks on copy: university naming and acronyms, brand pillar and value signals, key message, readability, call to action, off-brand colors or fonts mentioned, and optional campaign alignment. Returns findings and suggested scores for the mechanical criteria. Use with get_rubric, then judge voice yourself and call grade_content.",
    inputSchema: {
      text: z.string().min(1).describe("The copy to evaluate"),
      campaign: z.string().optional().describe("Campaign id to check alignment against, e.g. 'momentum'"),
    },
  },
  async ({ text, campaign }) => {
    let c;
    if (campaign) {
      c = loadCampaigns().campaigns.find((x) => x.id === campaign.toLowerCase());
      if (!c) return errorText(`Campaign "${campaign}" not found in the local campaign file.`);
    }
    return json(analyzeText(text, c));
  }
);

server.registerTool(
  "analyze_image",
  {
    title: "Analyze an image against WSU standards",
    description:
      "Measures an image file: size, dominant colors and how close each is to the WSU palette, share of brand-colored pixels, green/gold presence, and type-specific checks (resolution for photos, squareness for social icons). It cannot judge logos, composition or photo content; look at the image yourself for those. Provide a local file path, an https URL or base64 data.",
    inputSchema: {
      path: z.string().optional().describe("Path to an image file on the machine running this server"),
      url: z.string().url().optional().describe("https URL of the image"),
      base64: z.string().optional().describe("Base64 image data (optionally a data: URL)"),
      contentType: z.enum(CONTENT_TYPES).optional().describe("What the image is; defaults to design"),
    },
  },
  async ({ path, url, base64, contentType }) => {
    try {
      let source: Buffer | string;
      if (url) {
        const res = await fetch(url);
        if (!res.ok) return errorText(`Could not download ${url}: HTTP ${res.status}`);
        source = Buffer.from(await res.arrayBuffer());
      } else {
        source = await loadImage({ path, base64 });
      }
      return json(await analyzeImage(source, (contentType ?? "design") as ContentType));
    } catch (err) {
      return errorText(`Could not analyze the image: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
);

server.registerTool(
  "grade_content",
  {
    title: "Grade content",
    description:
      "Turn rubric scores into a final grade. Give every criterion from get_rubric a score of 0-4 (or null if it does not apply) with a short note, plus any critical violations. Returns a 0-100 score, letter grade, whether it meets WSU standards, a breakdown, top fixes and a Markdown report. Any critical violation caps the score at 59.",
    inputSchema: {
      contentType: z.enum(CONTENT_TYPES),
      title: z.string().optional().describe("Name of the piece being graded"),
      scores: z
        .array(
          z.object({
            criterion: z.string().describe("Criterion id from get_rubric"),
            score: z.number().min(0).max(4).nullable().describe("0-4, or null if not applicable"),
            notes: z.string().optional().describe("Why this score; what to fix"),
          })
        )
        .min(1),
      criticalViolations: z.array(z.string()).optional().describe("Critical violations observed, from the rubric's list"),
    },
  },
  async (input) => {
    try {
      return json(gradeContent(input));
    } catch (err) {
      return errorText(err instanceof Error ? err.message : String(err));
    }
  }
);

// ---------- Resources ----------

server.registerResource(
  "brand-overview",
  "wsu-brand://overview",
  { title: "Brand house", description: "Key message, pillars, values and voice.", mimeType: "application/json" },
  async (uri) => ({ contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(BRAND_HOUSE, null, 2) }] })
);

server.registerResource(
  "brand-colors",
  "wsu-brand://colors",
  { title: "Brand colors", description: "Full palette and color rules.", mimeType: "application/json" },
  async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify({ colors: COLORS, rules: COLOR_RULES }, null, 2) }],
  })
);

server.registerResource(
  "brand-guideline",
  new ResourceTemplate("wsu-brand://guidelines/{topic}", {
    list: async () => ({
      resources: ALL_SECTIONS.map((s) => ({ uri: `wsu-brand://guidelines/${s.id}`, name: s.title, mimeType: "text/markdown" })),
    }),
  }),
  { title: "Guideline section", description: "One section of the identity style guide as Markdown." },
  async (uri, { topic }) => {
    const s = ALL_SECTIONS.find((x) => x.id === topic);
    if (!s) throw new Error(`Unknown guideline topic: ${topic}`);
    const text = `# ${s.title}\n\n_Identity Style Guide, pp. ${s.pages}_\n\n${s.rules.map((r) => `- ${r}`).join("\n")}\n`;
    return { contents: [{ uri: uri.href, mimeType: "text/markdown", text }] };
  }
);

// ---------- Prompts ----------

server.registerPrompt(
  "write_on_brand",
  {
    title: "Write on-brand copy",
    description: "Draft copy in the Wayne State voice, optionally tied to a campaign.",
    argsSchema: {
      brief: z.string().describe("What to write, for whom and where it will run"),
      campaign: z.string().optional().describe("Campaign id to align with, e.g. 'momentum'"),
    },
  },
  ({ brief, campaign }) => {
    const c = campaign ? loadCampaigns().campaigns.find((x) => x.id === campaign.toLowerCase()) : undefined;
    const lines = [
      "You are writing for Wayne State University. Follow its brand voice.",
      `Key message: ${BRAND_HOUSE.keyMessage}`,
      `Brand pillars: ${BRAND_HOUSE.pillars.join("; ")}.`,
      `Our why: ${BRAND_HOUSE.why}`,
      `Values: ${BRAND_HOUSE.values.join(", ")}.`,
      ...BRAND_HOUSE.voice.map((v) => `- ${v}`),
    ];
    if (c) lines.push("", `Align with the "${c.name}" campaign.`, `Narrative: ${c.narrative}`, `Themes: ${c.themes.join(", ")}.`, `Call to action: ${c.cta}`);
    else if (campaign) lines.push("", `(Campaign "${campaign}" was not found in the local campaign file, so write without it.)`);
    lines.push("", `Brief: ${brief}`);
    return { messages: [{ role: "user", content: { type: "text", text: lines.join("\n") } }] };
  }
);

server.registerPrompt(
  "evaluate_content",
  {
    title: "Evaluate content against WSU standards",
    description: "Step-by-step evaluation and grading of a piece of content (text, photo, design, web page or social icon).",
    argsSchema: {
      contentType: z.enum(CONTENT_TYPES).describe("text, photo, design, web or social-icon"),
      content: z.string().optional().describe("The text to grade, or a file path/URL for an image"),
      campaign: z.string().optional().describe("Campaign id to align with, if any"),
    },
  },
  ({ contentType, content, campaign }) => {
    const isText = contentType === "text";
    const steps = [
      "Evaluate this content against Wayne State University's brand standards and grade it.",
      "",
      `1. Call get_rubric with contentType "${contentType}" and read every criterion and critical violation.`,
      isText
        ? `2. Call analyze_text with the text${campaign ? ` and campaign "${campaign}"` : ""}. Treat its suggested scores as a starting point.`
        : "2. If you have a file path or URL, call analyze_image with it and this content type. Then look at the image yourself: the tool measures colors and size but cannot see logos, layout, type or photo content.",
      "3. Use get_guidelines, get_colors, get_typography or check_color_contrast for any rule you need to confirm.",
      "4. Score each criterion 0-4 with a one-line reason. Use null only when a criterion truly does not apply. List any critical violations.",
      "5. Call grade_content with the scores, then share its report and the top fixes. Be specific and cite the guide pages.",
    ];
    if (campaign) steps.push("", `Campaign: ${campaign}`);
    if (content) steps.push("", isText ? "Content:" : "Image:", content);
    return { messages: [{ role: "user", content: { type: "text", text: steps.join("\n") } }] };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // Log to stderr: stdout is reserved for the MCP protocol.
  console.error("wsu-brand MCP server running on stdio");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});

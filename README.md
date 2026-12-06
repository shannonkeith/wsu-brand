# wsu-brand

A [Model Context Protocol](https://modelcontextprotocol.io) server that evaluates images, text and other content against Wayne State University's brand standards and grades how closely each piece meets them. It also gives AI assistants the standards themselves: the brand house and voice, colors, typography, logo rules, digital and social guidelines, and campaign messaging. It is written in TypeScript on the official MCP SDK and runs over stdio.

The rules come from the Wayne State **Identity Style Guide** (published February 2026, University Communications and Marketing). For official logo files, use the Digital Asset Management Library at [waynestate.photoshelter.com](https://waynestate.photoshelter.com).

**Install in Claude Desktop with one click:** [download wsu-brand.mcpb](https://github.com/shannonkeith/wsu-brand/releases/latest/download/wsu-brand.mcpb), then double-click it and click **Install**. Works on Mac and Windows, nothing else to install. [More details](#claude-desktop-one-click-extension).

## Grading content

Grading combines automatic measurements from the server with the judgment of the AI assistant that calls it (which can read the copy and look at the image):

1. **`get_rubric`** returns the weighted criteria for a content type: `text`, `photo`, `design` (graphics, print, slides, merchandise), `web` or `social-icon`.
2. **`analyze_text`** or **`analyze_image`** runs automatic checks and suggests scores for the measurable criteria.
3. The assistant scores every criterion from 0 to 4 (or n/a) and lists any critical violations.
4. **`grade_content`** turns those scores into a 0-100 score, a letter grade, a pass/fail against the standard, the top fixes and a Markdown report.

The `evaluate_content` prompt walks an assistant through these steps. In Claude, you can also just ask: *"Grade this flyer against WSU standards"* and attach it.

| Score | Grade | Meaning |
| --- | --- | --- |
| 90-100 | A | Meets WSU standards |
| 80-89 | B | Meets standards with minor fixes |
| 70-79 | C | Needs revision |
| 60-69 | D | Significant revision needed |
| 0-59 | F | Does not meet WSU standards |

Content "meets the standard" at 80 or above with no critical violations. Any critical violation (such as an altered logo, the seal used without permission, or an acronym in a logo lockup) caps the score at 59. If a criterion doesn't apply, its weight is spread across the others.

**What the automatic checks catch**

- *Text:* "WSU" used without "Wayne State", wrong university names, abbreviations like "Dept.", missing brand pillar and value signals, no call to action, long or hard-to-read sentences, off-brand hex colors or fonts mentioned in specs, gold type on green, and campaign theme and CTA use.
- *Images:* dominant colors and their nearest brand color, share of brand-colored pixels, whether green and gold are present, low contrast between the main colors, photo resolution, and square social icons. Logo correctness, layout, typefaces and photo content (active, connected, authentic) are judged by the assistant looking at the image.

`analyze_image` accepts a local file path, an https URL or base64 data.

## Tools

| Tool | What it does |
| --- | --- |
| `get_rubric` | Weighted grading criteria, the 0-4 scale and critical violations for a content type |
| `analyze_text` | Automatic brand checks on copy, with suggested scores |
| `analyze_image` | Color, size and format measurements of an image against the palette |
| `grade_content` | Converts criterion scores into a score, grade, top fixes and report |
| `get_brand_overview` | Key message, brand pillars, "our why", values and voice principles |
| `get_colors` | Palette with HEX, RGB, CMYK and Pantone, plus color rules. Filter by `primary`, `neutral`, `tint` or `vip` |
| `check_color_contrast` | Checks a text or logo color against a background for the 4.5:1 minimum and brand rules (for example, no gold type on green) |
| `match_brand_color` | Finds the nearest brand color to any hex value |
| `get_typography` | Typefaces, where each is used, and substitutions |
| `get_guidelines` | Rules for one topic: `primary-mark`, `shield`, `seal`, `unit-lockups`, `photography`, `web`, `email-and-covers`, `social`, `merchandise`, `environmental` |
| `search_guidelines` | Searches every rule for a word or phrase |
| `plan_unit_lockup` | Lays out lines, fonts and sizes for a school, college or department logo lockup and flags acronyms or too many lines |
| `get_campaign` | Campaign narrative, themes and call to action (see [Campaigns](#campaigns)) |

**Resources:** `wsu-brand://overview`, `wsu-brand://colors`, and `wsu-brand://guidelines/{topic}` (Markdown).

**Prompts:** `evaluate_content` runs a full evaluation and grade; `write_on_brand` drafts copy in the Wayne State voice from a brief, optionally aligned to a campaign.

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
npm run build
npm test          # starts the server and exercises every tool through a real MCP client
npm run inspect   # opens the MCP Inspector to try the tools by hand
```

## Connect a client

### Claude Code

```bash
claude mcp add wsu-brand -- node /absolute/path/to/wsu-brand/build/index.js
```

### Claude Desktop (one-click extension)

The easiest way: install the WSU Brand Checker as a Claude Desktop extension. Claude Desktop runs it with its own built-in Node.js, so there is nothing else to install.

1. [Download `wsu-brand.mcpb`](https://github.com/shannonkeith/wsu-brand/releases/latest/download/wsu-brand.mcpb) from the latest release (or build it yourself with `npm run bundle`, see below).
2. Double-click the file, or drag it onto Claude Desktop. You can also go to **Settings, Extensions** (in newer versions, **Settings, Desktop app**, then **Manage** next to Extensions), click **Advanced settings**, then **Install Extension...** and pick it.
3. Click **Install**. Optionally choose a `campaigns.json` file from the brand team in the extension's settings.
4. Start a new chat and ask *"What are Wayne State's primary colors?"* to check it works.

The extension works on Macs (Apple silicon and Intel) and Windows.

### Claude Desktop (manual config)

If you'd rather run it from a clone of this repository, build it (see Quick start), then add this to `claude_desktop_config.json` (Settings, Developer, Edit Config) and restart Claude Desktop:

```json
{
  "mcpServers": {
    "wsu-brand": {
      "command": "node",
      "args": ["/absolute/path/to/wsu-brand/build/index.js"]
    }
  }
}
```

### Building the extension

```bash
npm run bundle    # writes dist/wsu-brand.mcpb
```

The script builds the server, installs production dependencies with the image library's native binaries for macOS (arm64, x64) and Windows (x64, arm64), validates `manifest.json` and packs everything with the official [`@anthropic-ai/mcpb`](https://github.com/modelcontextprotocol/mcpb) CLI. Campaign drafts are never included in the bundle. CI also builds the bundle on every pull request and keeps it as a downloadable workflow artifact. When you bump the version, change it in `package.json`, `manifest.json` and `src/index.ts`.

To publish a new version, push a tag such as `v0.3.0` (`git tag v0.3.0 && git push origin v0.3.0`). The Release workflow tests the server, builds the bundle and publishes it as a GitHub release, so the download link above always gets the newest version.

## Campaigns

Campaign copy is often in draft, so it is **not stored in this repository**. The server reads it from `brand-data/campaigns.json`, which is gitignored. To set it up:

```bash
cp brand-data/campaigns.example.json brand-data/campaigns.json
# then fill in your campaigns
```

If you installed the Claude Desktop extension, choose the file in the extension's settings instead. To keep the file somewhere else when running from a clone, set `WSU_BRAND_CAMPAIGNS=/path/to/campaigns.json` in the server's environment (in Claude Desktop's config, add an `"env"` block next to `"args"`).

## Updating the brand data

All style guide content lives in `src/data/brand.ts`, with page references to the guide. Grading weights and criteria live in `src/grading/rubrics.ts`, so you can tune how strictly each standard counts. After any change, run `npm test` and rebuild.

Known issue in the February 2026 guide: on page 16 the hex values for Medium Gold and Light Gold are printed swapped relative to their RGB and CMYK values. This server follows the printed swatches (Medium Gold `#FFD55D`, Light Gold `#FEE4A2`).

## Project layout

```
src/index.ts             server: tools, resources and prompt
src/data/brand.ts        style guide content
src/data/campaigns.ts    campaign file loader
src/color.ts             contrast and color matching
src/lockup.ts            unit lockup planner
src/grading/rubrics.ts   grading criteria, weights and grade bands
src/grading/text.ts      automatic text checks
src/grading/image.ts     automatic image checks (uses sharp)
src/grading/grade.ts     score calculation and report
brand-data/              campaign example (real campaigns.json is gitignored)
manifest.json            Claude Desktop extension manifest
scripts/build-mcpb.sh    builds dist/wsu-brand.mcpb
test/server.test.mjs     end-to-end tests using the MCP client SDK
```

Note: the server speaks MCP over stdout, so log with `console.error`, never `console.log`.

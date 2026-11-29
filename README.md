# wsu-brand

A [Model Context Protocol](https://modelcontextprotocol.io) server that gives AI assistants Wayne State University's brand and identity standards: the brand house and voice, colors, typography, logo rules, digital and social guidelines, and campaign messaging. It is written in TypeScript on the official MCP SDK and runs over stdio.

The rules come from the Wayne State **Identity Style Guide** (published February 2026, University Communications and Marketing). For official logo files, use the Digital Asset Management Library at [waynestate.photoshelter.com](https://waynestate.photoshelter.com).

## Tools

| Tool | What it does |
| --- | --- |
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

**Prompt:** `write_on_brand` drafts copy in the Wayne State voice from a brief, optionally aligned to a campaign.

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

### Claude Desktop

Add this to `claude_desktop_config.json` (Settings, Developer, Edit Config), then restart Claude Desktop:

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

## Campaigns

Campaign copy is often in draft, so it is **not stored in this repository**. The server reads it from `brand-data/campaigns.json`, which is gitignored. To set it up:

```bash
cp brand-data/campaigns.example.json brand-data/campaigns.json
# then fill in your campaigns
```

To keep the file somewhere else, set `WSU_BRAND_CAMPAIGNS=/path/to/campaigns.json` in the server's environment (in Claude Desktop, add an `"env"` block next to `"args"`).

## Updating the brand data

All style guide content lives in `src/data/brand.ts`, with page references to the guide. When the guide changes, edit that file, run `npm test`, and rebuild.

Known issue in the February 2026 guide: on page 16 the hex values for Medium Gold and Light Gold are printed swapped relative to their RGB and CMYK values. This server follows the printed swatches (Medium Gold `#FFD55D`, Light Gold `#FEE4A2`).

## Project layout

```
src/index.ts             server: tools, resources and prompt
src/data/brand.ts        style guide content
src/data/campaigns.ts    campaign file loader
src/color.ts             contrast and color matching
src/lockup.ts            unit lockup planner
brand-data/              campaign example (real campaigns.json is gitignored)
test/server.test.mjs     end-to-end tests using the MCP client SDK
```

Note: the server speaks MCP over stdout, so log with `console.error`, never `console.log`.

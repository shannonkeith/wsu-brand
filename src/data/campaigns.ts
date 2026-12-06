import { readFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

export const CampaignSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string().optional(),
  asOf: z.string().optional(),
  narrative: z.string(),
  themes: z.array(z.string()),
  cta: z.string(),
});
export type Campaign = z.infer<typeof CampaignSchema>;

const here = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CAMPAIGNS_FILE = resolve(here, "../../brand-data/campaigns.json");

/**
 * Campaign copy is kept out of the repository (brand-data/campaigns.json is
 * gitignored) so draft messaging is not published. Point WSU_BRAND_CAMPAIGNS
 * at a different JSON file to override the location.
 */
/**
 * The Claude Desktop extension passes the optional "Campaign file" setting
 * through WSU_BRAND_CAMPAIGNS. When the setting is left empty it can arrive as
 * an empty string or an unexpanded placeholder, so treat both as "not set".
 */
export function campaignsFileFromEnv(value = process.env.WSU_BRAND_CAMPAIGNS): string {
  const v = value?.trim();
  return v && !v.startsWith("${") ? v : DEFAULT_CAMPAIGNS_FILE;
}

export function loadCampaigns(file = campaignsFileFromEnv()): {
  campaigns: Campaign[];
  source: string | null;
} {
  if (!existsSync(file)) return { campaigns: [], source: null };
  const parsed = z.array(CampaignSchema).parse(JSON.parse(readFileSync(file, "utf8")));
  return { campaigns: parsed, source: file };
}

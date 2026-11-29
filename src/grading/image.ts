import sharp from "sharp";
import { COLORS, type BrandColor } from "../data/brand.js";
import { contrastRatio, nearestBrandColor, parseHex, toHex } from "../color.js";
import type { ContentType } from "./rubrics.js";
import type { Finding } from "./text.js";

type RGB = [number, number, number];

export interface ImageAnalysis {
  width: number;
  height: number;
  format: string | undefined;
  aspectRatio: number;
  dominantColors: { hex: string; share: number; nearestBrand: string; distance: number; onBrand: boolean }[];
  brandColorShare: number;
  greenPresent: boolean;
  goldPresent: boolean;
  topPairContrast: number | null;
  findings: Finding[];
  suggestedScores: Record<string, { score: number; reason: string }>;
}

/** Distance under which a pixel counts as a brand color. */
const BRAND_TOLERANCE = 40;

const BRAND_RGB: { color: BrandColor; rgb: RGB }[] = COLORS.flatMap((c) => {
  const rgb = c.hex ? parseHex(c.hex) : null;
  return rgb ? [{ color: c, rgb }] : [];
});

const dist = (a: RGB, b: RGB) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

function kmeans(pixels: RGB[], k: number, iterations = 12): { center: RGB; count: number }[] {
  // Deterministic init: evenly spaced samples.
  let centers: RGB[] = Array.from({ length: k }, (_, i) => pixels[Math.floor((i * pixels.length) / k)]);
  let assign = new Array(pixels.length).fill(0);
  for (let it = 0; it < iterations; it++) {
    assign = pixels.map((p) => {
      let best = 0;
      let bd = Infinity;
      centers.forEach((c, i) => {
        const d = dist(p, c);
        if (d < bd) [bd, best] = [d, i];
      });
      return best;
    });
    centers = centers.map((c, i) => {
      const members = pixels.filter((_, j) => assign[j] === i);
      if (!members.length) return c;
      return [0, 1, 2].map((ch) => Math.round(members.reduce((s, m) => s + m[ch], 0) / members.length)) as RGB;
    });
  }
  const counts = new Array(k).fill(0);
  assign.forEach((a) => counts[a]++);
  // Merge near-duplicate clusters.
  const out: { center: RGB; count: number }[] = [];
  centers.forEach((c, i) => {
    if (!counts[i]) return;
    const near = out.find((o) => dist(o.center, c) < 12);
    if (near) near.count += counts[i];
    else out.push({ center: c, count: counts[i] });
  });
  return out.sort((a, b) => b.count - a.count);
}

export async function loadImage(input: { path?: string; base64?: string }): Promise<Buffer | string> {
  if (input.path) return input.path;
  if (input.base64) return Buffer.from(input.base64.replace(/^data:[^,]+,/, ""), "base64");
  throw new Error("Provide either path or base64.");
}

export async function analyzeImage(source: Buffer | string, contentType: ContentType = "design"): Promise<ImageAnalysis> {
  const meta = await sharp(source).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const { data, info } = await sharp(source).flatten({ background: "#ffffff" }).resize(96, 96, { fit: "inside" }).raw().toBuffer({ resolveWithObject: true });
  const pixels: RGB[] = [];
  for (let i = 0; i < data.length; i += info.channels) pixels.push([data[i], data[i + 1], data[i + 2]]);

  const clusters = kmeans(pixels, 6);
  const total = pixels.length;
  const dominantColors = clusters.slice(0, 6).map(({ center, count }) => {
    const { color, distance } = nearestBrandColor(center);
    return { hex: toHex(center), share: Math.round((count / total) * 1000) / 10, nearestBrand: color.name, distance: Math.round(distance), onBrand: distance <= BRAND_TOLERANCE };
  });

  let brandPixels = 0;
  let greenPixels = 0;
  let goldPixels = 0;
  for (const p of pixels) {
    let best: { color: BrandColor; d: number } | null = null;
    for (const b of BRAND_RGB) {
      const d = dist(p, b.rgb);
      if (!best || d < best.d) best = { color: b.color, d };
    }
    if (best && best.d <= BRAND_TOLERANCE) {
      brandPixels++;
      if (best.color.id.includes("green")) greenPixels++;
      if (best.color.id.includes("gold")) goldPixels++;
    }
  }
  const brandColorShare = Math.round((brandPixels / total) * 1000) / 10;
  const greenPresent = greenPixels / total >= 0.02;
  const goldPresent = goldPixels / total >= 0.02;

  const topPairContrast = clusters.length >= 2 ? Math.round(contrastRatio(clusters[0].center, clusters[1].center) * 100) / 100 : null;

  const findings: Finding[] = [];
  const suggested: ImageAnalysis["suggestedScores"] = {};
  const longest = Math.max(width, height);

  if (contentType === "photo") {
    if (longest < 1200) findings.push({ criterion: "technical", severity: "warning", message: `Only ${width}x${height}px. Use at least 1200px on the long side for web and much more for print.` });
    suggested.technical = { score: longest >= 2000 ? 4 : longest >= 1200 ? 3 : longest >= 800 ? 2 : 1, reason: `${width}x${height}px (sharpness and exposure need a visual check)` };
  } else {
    const offBrand = dominantColors.filter((c) => !c.onBrand && c.share >= 8);
    for (const c of offBrand) findings.push({ criterion: "color", severity: "warning", message: `${c.hex} covers ${c.share}% of the image and is not a brand color (nearest: ${c.nearestBrand}).` });
    if (!greenPresent && !goldPresent) findings.push({ criterion: "color", severity: "warning", message: "Neither Wayne State green nor gold is clearly present." });
    else if (!greenPresent || !goldPresent) findings.push({ criterion: "color", severity: "info", message: `Only ${greenPresent ? "green" : "gold"} is clearly present; materials should clearly reflect both primary colors.` });
    const colorScore = (greenPresent ? 1.5 : 0) + (goldPresent ? 1.5 : 0) + (brandColorShare >= 70 ? 1 : brandColorShare >= 50 ? 0.5 : 0);
    suggested.color = { score: Math.min(4, Math.round(colorScore)), reason: `${brandColorShare}% of pixels are brand colors; green ${greenPresent ? "yes" : "no"}, gold ${goldPresent ? "yes" : "no"}` };
    if (topPairContrast !== null && topPairContrast < 1.5 && clusters.length >= 2) {
      findings.push({ criterion: "contrast", severity: "info", message: `The two dominant colors (${dominantColors[0].hex}, ${dominantColors[1].hex}) have low contrast (${topPairContrast}:1). Check that text and logos on them reach 4.5:1.` });
    }
  }

  if (contentType === "social-icon") {
    if (width !== height) findings.push({ criterion: "shield-size", severity: "warning", message: `Icon is ${width}x${height}px; social icons should be square.` });
    if (longest < 400) findings.push({ criterion: "simplicity", severity: "info", message: "Icon is small; export at least 400x400px so it stays sharp." });
  }
  if (contentType === "web" && longest < 800) {
    findings.push({ criterion: "logo-quality", severity: "info", message: "Screenshot is small; logo size and pixelation are hard to judge." });
  }

  return {
    width,
    height,
    format: meta.format,
    aspectRatio: height ? Math.round((width / height) * 100) / 100 : 0,
    dominantColors,
    brandColorShare,
    greenPresent,
    goldPresent,
    topPairContrast,
    findings,
    suggestedScores: suggested,
  };
}

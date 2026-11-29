import { COLORS, type BrandColor } from "./data/brand.js";

export function parseHex(input: string): [number, number, number] | null {
  const m = input.trim().replace(/^#/, "").match(/^([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance([r, g, b]: [number, number, number]): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Resolve a brand color id/name ("green", "Medium Gold") or a hex string. */
export function resolveColor(input: string): { rgb: [number, number, number]; brand?: BrandColor } | null {
  const key = input.trim().toLowerCase().replace(/\s+/g, "-");
  const brand = COLORS.find((c) => c.id === key || c.name.toLowerCase().replace(/\s+/g, "-") === key);
  if (brand) {
    const rgb = brand.hex ? parseHex(brand.hex) : null;
    return rgb ? { rgb, brand } : null;
  }
  const rgb = parseHex(input);
  if (!rgb) return null;
  return { rgb, brand: COLORS.find((c) => c.hex && c.hex.toLowerCase() === toHex(rgb).toLowerCase()) };
}

export function toHex(rgb: [number, number, number]): string {
  return "#" + rgb.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function nearestBrandColor(rgb: [number, number, number]): { color: BrandColor; distance: number } {
  let best: { color: BrandColor; distance: number } | null = null;
  for (const c of COLORS) {
    const other = c.hex ? parseHex(c.hex) : null;
    if (!other) continue;
    const d = Math.sqrt(other.reduce((s, v, i) => s + (v - rgb[i]) ** 2, 0));
    if (!best || d < best.distance) best = { color: c, distance: d };
  }
  return best!;
}

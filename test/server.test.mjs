import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

// Use a fixture campaign file so tests never depend on private campaign copy.
const dir = mkdtempSync(join(tmpdir(), "wsu-brand-"));
const campaignsFile = join(dir, "campaigns.json");
writeFileSync(
  campaignsFile,
  JSON.stringify([
    { id: "fixture", name: "Fixture", narrative: "A test story.", themes: ["One", "Two"], cta: "Act now" },
  ])
);

let client;
const call = async (name, args = {}) => {
  const res = await client.callTool({ name, arguments: args });
  return { ...res, data: res.isError ? null : JSON.parse(res.content[0].text) };
};

before(async () => {
  client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(
    new StdioClientTransport({
      command: "node",
      args: ["build/index.js"],
      env: { ...process.env, WSU_BRAND_CAMPAIGNS: campaignsFile },
    })
  );
});
after(async () => client?.close());

test("lists the brand tools", async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), [
    "analyze_image",
    "analyze_text",
    "check_color_contrast",
    "get_brand_overview",
    "get_campaign",
    "get_colors",
    "get_guidelines",
    "get_rubric",
    "get_typography",
    "grade_content",
    "match_brand_color",
    "plan_unit_lockup",
    "search_guidelines",
  ]);
});

test("brand overview has the key message and pillars", async () => {
  const { data } = await call("get_brand_overview");
  assert.equal(data.keyMessage, "Wayne State is an engine of opportunity.");
  assert.equal(data.pillars.length, 3);
});

test("primary colors are green and gold", async () => {
  const { data } = await call("get_colors", { role: "primary" });
  assert.deepEqual(data.colors.map((c) => c.hex), ["#0C5449", "#FFCC33"]);
});

test("every color with a hex has matching RGB", async () => {
  const { data } = await call("get_colors");
  for (const c of data.colors.filter((c) => c.hex && c.rgb)) {
    const hex = "#" + c.rgb.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
    assert.equal(hex, c.hex.toUpperCase(), c.name);
  }
});

test("white on green passes, gold on green is flagged", async () => {
  const ok = await call("check_color_contrast", { foreground: "white", background: "green" });
  assert.equal(ok.data.passes, true);
  assert.ok(ok.data.contrastRatio > 8);

  const bad = await call("check_color_contrast", { foreground: "gold", background: "#0C5449" });
  assert.equal(bad.data.passes, false);
  assert.match(bad.data.warnings[0], /gold type on green/);
});

test("white on gold fails contrast", async () => {
  const { data } = await call("check_color_contrast", { foreground: "#fff", background: "gold" });
  assert.equal(data.meetsMinimum, false);
});

test("bad color input returns an error", async () => {
  const res = await call("check_color_contrast", { foreground: "not-a-color", background: "green" });
  assert.equal(res.isError, true);
});

test("match_brand_color finds the nearest brand color", async () => {
  const exact = await call("match_brand_color", { hex: "#0c5449" });
  assert.equal(exact.data.onBrand, true);
  const near = await call("match_brand_color", { hex: "#0B5A4A" });
  assert.equal(near.data.nearest.id, "green");
});

test("guidelines list topics and return a section", async () => {
  const list = await call("get_guidelines");
  assert.ok(list.data.some((s) => s.id === "web"));
  const web = await call("get_guidelines", { topic: "web" });
  assert.ok(web.data.rules.some((r) => r.includes("favicon")));
});

test("search finds rules across sections", async () => {
  const { data } = await call("search_guidelines", { query: "acronym" });
  assert.ok(data.count >= 2);
});

test("lockup ends with Wayne State University and rejects acronyms", async () => {
  const good = await call("plan_unit_lockup", { unitName: "Academic Services", parentUnit: "College of Education" });
  assert.equal(good.data.valid, true);
  assert.deepEqual(good.data.lines.map((l) => l.text), ["ACADEMIC SERVICES", "COLLEGE OF EDUCATION", "WAYNE STATE UNIVERSITY"]);
  assert.equal(good.data.lines[0].style, "Lato Bold 12 pt");

  const bad = await call("plan_unit_lockup", { unitName: "CLAS Advising" });
  assert.equal(bad.data.valid, false);
  assert.match(bad.data.problems[0], /CLAS/);

  const abbr = await call("plan_unit_lockup", { unitName: "Dept. of Chemistry" });
  assert.equal(abbr.data.valid, false);
});

test("campaigns load from the configured file", async () => {
  const list = await call("get_campaign");
  assert.equal(list.data[0].id, "fixture");
  const one = await call("get_campaign", { id: "fixture" });
  assert.equal(one.data.cta, "Act now");
  const missing = await call("get_campaign", { id: "nope" });
  assert.equal(missing.isError, true);
});

test("resources and prompt work", async () => {
  const { resources } = await client.listResources();
  assert.ok(resources.some((r) => r.uri === "wsu-brand://colors"));
  const section = await client.readResource({ uri: "wsu-brand://guidelines/social" });
  assert.match(section.contents[0].text, /70%/);
  const prompt = await client.getPrompt({ name: "write_on_brand", arguments: { brief: "A tweet", campaign: "fixture" } });
  assert.match(prompt.messages[0].content.text, /engine of opportunity/);
  assert.match(prompt.messages[0].content.text, /Act now/);
});

// ---------- Grading ----------

test("every rubric's weights add up to 100", async () => {
  for (const type of ["text", "photo", "design", "web", "social-icon"]) {
    const { data } = await call("get_rubric", { contentType: type });
    assert.equal(data.criteria.reduce((s, c) => s + c.weight, 0), 100, type);
  }
});

test("analyze_text rewards on-brand copy and flags off-brand copy", async () => {
  const good = await call("analyze_text", {
    text: "At Wayne State, students and faculty turn research into opportunity for Detroit and beyond. Our community drives innovation that strengthens neighborhoods across Michigan. Join us and see where your ambition can go.",
  });
  assert.equal(good.data.callToAction.found, true);
  assert.ok(good.data.pillars.every((p) => p.matches.length > 0));
  assert.equal(good.data.findings.filter((f) => f.severity !== "info").length, 0);
  assert.equal(good.data.suggestedScores.naming.score, 4);

  const bad = await call("analyze_text", {
    text: "WSU Dept. of Chemistry event. Flyer uses Comic Sans with gold text on green and #FF0000 accents.",
  });
  const criteria = bad.data.findings.map((f) => f.criterion);
  for (const c of ["naming", "typography", "contrast", "color", "cta"]) assert.ok(criteria.includes(c), c);
  assert.ok(bad.data.findings.some((f) => f.severity === "critical"));
});

test("analyze_text checks campaign alignment", async () => {
  const { data } = await call("analyze_text", { text: "One step, then two. Act now at wayne.edu.", campaign: "fixture" });
  assert.equal(data.campaign.ctaUsed, true);
  assert.deepEqual(data.campaign.themesUsed, []);
  const missing = await call("analyze_text", { text: "Hello", campaign: "nope" });
  assert.equal(missing.isError, true);
});

test("analyze_image measures brand colors", async () => {
  // Left half Wayne State green, right half gold.
  const onBrand = await sharp({ create: { width: 200, height: 100, channels: 3, background: "#0C5449" } })
    .composite([{ input: { create: { width: 100, height: 100, channels: 3, background: "#FFCC33" } }, left: 100, top: 0 }])
    .png()
    .toBuffer();
  const good = await call("analyze_image", { base64: onBrand.toString("base64") });
  assert.equal(good.data.greenPresent, true);
  assert.equal(good.data.goldPresent, true);
  assert.ok(good.data.brandColorShare > 95);
  assert.equal(good.data.suggestedScores.color.score, 4);

  const path = join(dir, "off.png");
  await sharp({ create: { width: 300, height: 200, channels: 3, background: "#8E24AA" } }).png().toFile(path);
  const bad = await call("analyze_image", { path, contentType: "social-icon" });
  assert.equal(bad.data.greenPresent, false);
  assert.ok(bad.data.findings.some((f) => f.criterion === "color"));
  assert.ok(bad.data.findings.some((f) => /square/.test(f.message)));

  const photo = await call("analyze_image", { path, contentType: "photo" });
  assert.ok(photo.data.findings.some((f) => f.criterion === "technical"));

  const broken = await call("analyze_image", { path: join(dir, "missing.png") });
  assert.equal(broken.isError, true);
});

const photoScores = (overrides = {}) =>
  ["active", "connected", "authentic", "technical"].map((criterion) => ({ criterion, score: 4, ...overrides[criterion] }));

test("grade_content scores, redistributes n/a and caps critical violations", async () => {
  const perfect = await call("grade_content", { contentType: "photo", scores: photoScores() });
  assert.equal(perfect.data.score, 100);
  assert.equal(perfect.data.grade, "A");
  assert.equal(perfect.data.meetsStandard, true);

  const mixed = await call("grade_content", {
    contentType: "photo",
    title: "Commencement hero",
    scores: photoScores({ connected: { score: 2, notes: "Single subject" }, technical: { score: null } }),
  });
  // connected = 25/85 of weight at half credit -> 100 - 14.7
  assert.equal(mixed.data.score, 85.3);
  assert.equal(mixed.data.grade, "B");
  assert.match(mixed.data.topFixes[0], /Connected/);
  assert.match(mixed.data.report, /Commencement hero/);

  const capped = await call("grade_content", {
    contentType: "photo",
    scores: photoScores(),
    criticalViolations: ["Logo altered"],
  });
  assert.equal(capped.data.score, 59);
  assert.equal(capped.data.grade, "F");
  assert.equal(capped.data.meetsStandard, false);

  const incomplete = await call("grade_content", { contentType: "photo", scores: [{ criterion: "active", score: 3 }] });
  assert.equal(incomplete.isError, true);
  assert.match(incomplete.content[0].text, /Missing scores/);
});

test("evaluate_content prompt walks through the steps", async () => {
  const prompt = await client.getPrompt({ name: "evaluate_content", arguments: { contentType: "text", content: "Hi" } });
  const text = prompt.messages[0].content.text;
  for (const tool of ["get_rubric", "analyze_text", "grade_content"]) assert.match(text, new RegExp(tool));
});

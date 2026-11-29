import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
    "check_color_contrast",
    "get_brand_overview",
    "get_campaign",
    "get_colors",
    "get_guidelines",
    "get_typography",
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

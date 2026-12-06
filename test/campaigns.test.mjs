import { test } from "node:test";
import assert from "node:assert/strict";
import { campaignsFileFromEnv, DEFAULT_CAMPAIGNS_FILE } from "../build/data/campaigns.js";

test("empty or unexpanded extension setting falls back to the default file", () => {
  assert.equal(campaignsFileFromEnv(undefined), DEFAULT_CAMPAIGNS_FILE);
  assert.equal(campaignsFileFromEnv(""), DEFAULT_CAMPAIGNS_FILE);
  assert.equal(campaignsFileFromEnv("  "), DEFAULT_CAMPAIGNS_FILE);
  assert.equal(campaignsFileFromEnv("${user_config.campaigns_file}"), DEFAULT_CAMPAIGNS_FILE);
});

test("a chosen campaign file is used", () => {
  assert.equal(campaignsFileFromEnv("/tmp/campaigns.json"), "/tmp/campaigns.json");
});

test("the extension manifest matches the package version", async () => {
  const { readFileSync } = await import("node:fs");
  const manifest = JSON.parse(readFileSync(new URL("../manifest.json", import.meta.url)));
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
  assert.equal(manifest.version, pkg.version);
  assert.equal(manifest.server.entry_point, "build/index.js");
});

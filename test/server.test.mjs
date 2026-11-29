import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("server exposes and runs sample tools", async () => {
  const client = new Client({ name: "test-client", version: "0.0.0" });
  await client.connect(
    new StdioClientTransport({ command: "node", args: ["build/index.js"] })
  );
  try {
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((t) => t.name).sort(), ["add", "echo"]);

    const echo = await client.callTool({ name: "echo", arguments: { message: "hi" } });
    assert.equal(echo.content[0].text, "hi");

    const sum = await client.callTool({ name: "add", arguments: { a: 2, b: 3 } });
    assert.equal(sum.content[0].text, "5");

    const res = await client.readResource({ uri: "info://about" });
    assert.match(res.contents[0].text, /TypeScript MCP starter/);
  } finally {
    await client.close();
  }
});

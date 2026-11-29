#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "wsu-brand",
  version: "0.1.0",
});

// Sample tool: replace or extend with your own.
server.registerTool(
  "echo",
  {
    title: "Echo",
    description: "Echo back the provided message.",
    inputSchema: { message: z.string().describe("Text to echo back") },
  },
  async ({ message }) => ({
    content: [{ type: "text", text: message }],
  })
);

server.registerTool(
  "add",
  {
    title: "Add numbers",
    description: "Add two numbers and return the sum.",
    inputSchema: {
      a: z.number().describe("First number"),
      b: z.number().describe("Second number"),
    },
  },
  async ({ a, b }) => ({
    content: [{ type: "text", text: String(a + b) }],
  })
);

// Sample resource: a static piece of data clients can read.
server.registerResource(
  "about",
  "info://about",
  {
    title: "About this server",
    description: "Basic information about this MCP server.",
    mimeType: "text/plain",
  },
  async (uri) => ({
    contents: [
      { uri: uri.href, text: "wsu-brand: a TypeScript MCP starter." },
    ],
  })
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

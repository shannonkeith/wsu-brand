# wsu-brand

A starter [Model Context Protocol](https://modelcontextprotocol.io) server written in TypeScript with the official SDK. It runs over stdio and ships with two sample tools and one sample resource that you can replace with your own.

| Kind | Name | What it does |
| --- | --- | --- |
| Tool | `echo` | Returns the message you send it |
| Tool | `add` | Adds two numbers |
| Resource | `info://about` | Plain-text info about the server |

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
npm run build
npm test          # starts the server and calls each tool through a real MCP client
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

## Add your own tool

Tools live in `src/index.ts`. Register one with a name, a description, and a [zod](https://zod.dev) input schema:

```ts
server.registerTool(
  "greet",
  {
    description: "Say hello to someone",
    inputSchema: { name: z.string() },
  },
  async ({ name }) => ({ content: [{ type: "text", text: `Hello, ${name}!` }] })
);
```

Rebuild with `npm run build` and restart your client to pick it up.

Note: the server speaks MCP over stdout, so log with `console.error`, never `console.log`.

## Project layout

```
src/index.ts             server, tools and resources
test/server.test.mjs     end-to-end test using the MCP client SDK
.github/workflows/ci.yml builds and tests on every push and pull request
```

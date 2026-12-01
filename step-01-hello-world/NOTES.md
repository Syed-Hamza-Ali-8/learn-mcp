Live MCP URL: https://learn-mcp-step-01.syed-hamza-ali.workers.dev/mcp

# Step 01: Hello World Notes

## Run locally

From `step-01-hello-world/`:

```bash
npm install
npm run dev
```

This starts the local Worker at `http://localhost:8787`, exposing the stateless MCP endpoint at `http://localhost:8787/mcp` (all other routes return `404 Not Found`). Point the MCP Inspector at `http://localhost:8787/mcp` using Streamable HTTP transport to inspect `greet` and `get_time`.

## Test

Run type-checking (`wrangler types && tsc`) and the Vitest Workers test suite:

```bash
npm run typecheck
npm test
```

> **Note on Vitest compatibility date:** [wrangler.jsonc](./wrangler.jsonc) uses `2026-12-01`, while [vitest.config.ts](./vitest.config.ts) sets `miniflare.compatibilityDate` to `"2026-08-22"` because `@cloudflare/vitest-pool-workers@0.23.0` bundles an older `workerd` binary whose maximum supported compatibility date is `"2026-08-22"`. Node.js compatibility is still enabled by default from `2026-08-04`.

## Deploy

Authenticate with Cloudflare if needed (`npx wrangler login`), then deploy the `learn-mcp-step-01` Worker:

```bash
npm run deploy
```

import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server";

// Create the stateless handler once at module load; it calls createServer()
// on every incoming request so no server or request state is shared across calls.
const mcpHandler = createMcpHandler(createServer, {
  route: "/mcp",
});

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/mcp") {
      return new Response("Not Found", { status: 404 });
    }

    return mcpHandler(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;

import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

interface JsonRpcToolCallResponse {
  jsonrpc: string;
  id: number;
  result?: {
    isError?: boolean;
    content: Array<{ type: string; text?: string }>;
    structuredContent?: Record<string, unknown>;
  };
  error?: { code: number; message: string };
}

async function parseMcpJsonRpc(response: Response): Promise<JsonRpcToolCallResponse> {
  const contentType = response.headers.get("content-type") ?? "";
  const raw = await response.text();

  if (contentType.includes("text/event-stream")) {
    const dataLine = raw
      .split(/\r?\n/)
      .find((line) => line.startsWith("data: "));
    if (!dataLine) {
      throw new Error(`Expected SSE data line in response: ${raw}`);
    }
    return JSON.parse(dataLine.slice("data: ".length)) as JsonRpcToolCallResponse;
  }

  return JSON.parse(raw) as JsonRpcToolCallResponse;
}

function callTool(id: number, name: string, args: Record<string, unknown>): Promise<Response> {
  return exports.default.fetch("http://localhost/mcp", {
    method: "POST",
    headers: {
      // Synthetic Worker fetch() calls omit Host; agents/mcp/server rejects missing Host on localhost with 403.
      host: "localhost",
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
}

describe("learn-mcp-step-01 stateless MCP server", () => {
  it("handles 20 concurrent greet tool calls without mixing up names", async () => {
    const names = Array.from(
      { length: 20 },
      (_, index) => `Learner-${String(index + 1).padStart(2, "0")}`,
    );

    const responses = await Promise.all(
      names.map((name, index) => callTool(index + 1, "greet", { name })),
    );

    const payloads = await Promise.all(
      responses.map(async (response) => {
        expect(response.status).toBe(200);
        return parseMcpJsonRpc(response);
      }),
    );

    for (const [index, name] of names.entries()) {
      const payload = payloads[index];
      expect(payload.id).toBe(index + 1);
      expect(payload.error).toBeUndefined();
      expect(payload.result?.isError).not.toBe(true);

      const text = payload.result?.content[0]?.text ?? "";
      expect(text).toContain(name);
      expect(payload.result?.structuredContent).toEqual({
        greeting: `Hello, ${name}! Welcome to Stockroom's MCP server.`,
        name,
      });
    }
  });

  it("returns 404 Not Found for routes other than /mcp", async () => {
    const response = await exports.default.fetch("http://localhost/");
    expect(response.status).toBe(404);
    expect(await response.text()).toBe("Not Found");
  });

  it("returns UTC time when get_time is called with no arguments", async () => {
    const response = await callTool(98, "get_time", {});
    expect(response.status).toBe(200);

    const payload = await parseMcpJsonRpc(response);
    expect(payload.error).toBeUndefined();
    expect(payload.result?.isError).not.toBe(true);
    expect(payload.result?.content[0]?.text).toContain("Current time in UTC:");
    expect(payload.result?.structuredContent).toMatchObject({
      timezone: "UTC",
    });
    expect(typeof payload.result?.structuredContent?.iso).toBe("string");
    expect(typeof payload.result?.structuredContent?.formatted).toBe("string");
  });

  it("returns Asia/Karachi time when get_time is called with Asia/Karachi", async () => {
    const response = await callTool(99, "get_time", { timezone: "Asia/Karachi" });
    expect(response.status).toBe(200);

    const payload = await parseMcpJsonRpc(response);
    expect(payload.error).toBeUndefined();
    expect(payload.result?.isError).not.toBe(true);
    expect(payload.result?.content[0]?.text).toContain("Current time in Asia/Karachi:");
    expect(payload.result?.structuredContent).toMatchObject({
      timezone: "Asia/Karachi",
    });
    expect(typeof payload.result?.structuredContent?.iso).toBe("string");
    expect(typeof payload.result?.structuredContent?.formatted).toBe("string");
  });

  it("returns a recoverable isError result for an invalid timezone in get_time", async () => {
    const response = await callTool(100, "get_time", { timezone: "Mars/Olympus_Mons" });
    expect(response.status).toBe(200);

    const payload = await parseMcpJsonRpc(response);
    expect(payload.result?.isError).toBe(true);
    expect(payload.result?.content[0]?.text).toContain("Invalid IANA timezone");
  });
});

import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

const GreetInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name must not be empty.")
    .max(100, "Name must be 100 characters or fewer.")
    .describe("Name of the person to greet."),
});

const GreetOutputSchema = z.object({
  greeting: z.string(),
  name: z.string(),
});

const GetTimeInputSchema = z.object({
  timezone: z
    .string()
    .trim()
    .min(1, "Timezone must not be empty when provided.")
    .max(100, "Timezone must be 100 characters or fewer.")
    .optional()
    .describe(
      "Optional IANA timezone identifier (for example 'UTC', 'America/New_York', or 'Asia/Karachi'). Defaults to 'UTC'.",
    ),
});

const GetTimeOutputSchema = z.object({
  timezone: z.string(),
  iso: z.string(),
  formatted: z.string(),
});

/**
 * Builds a fresh stateless McpServer instance for a single request.
 * No request state is stored outside this function.
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "learn-mcp-step-01",
    version: "0.1.0",
  });

  server.registerTool(
    "greet",
    {
      title: "Greet User",
      description:
        "Return a friendly greeting for a given name. Use when the user asks to be greeted or wants to test the server connection. Does not store the name or look up user accounts.",
      inputSchema: GreetInputSchema,
      outputSchema: GreetOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ name }) => {
      const greeting = `Hello, ${name}! Welcome to Stockroom's MCP server.`;
      const structuredContent = { greeting, name };

      return {
        content: [{ type: "text", text: greeting }],
        structuredContent,
      };
    },
  );

  server.registerTool(
    "get_time",
    {
      title: "Get Current Time",
      description:
        "Return the current date and time for an optional IANA timezone, defaulting to UTC. Does not convert historical timestamps or resolve city names to timezones.",
      inputSchema: GetTimeInputSchema,
      outputSchema: GetTimeOutputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async ({ timezone }) => {
      const targetTimezone = timezone ?? "UTC";

      let formatter: Intl.DateTimeFormat;
      try {
        formatter = new Intl.DateTimeFormat("en-US", {
          timeZone: targetTimezone,
          dateStyle: "full",
          timeStyle: "long",
        });
      } catch (error) {
        if (error instanceof RangeError) {
          return {
            isError: true,
            content: [
              {
                type: "text",
                text: `Invalid IANA timezone "${targetTimezone}". Pass a valid IANA identifier such as "UTC", "America/New_York", or "Asia/Karachi", or omit timezone to use UTC.`,
              },
            ],
          };
        }
        throw error;
      }

      const now = new Date();
      const canonicalTimezone = formatter.resolvedOptions().timeZone;
      const formatted = formatter.format(now);
      const iso = now.toISOString();
      const structuredContent = {
        timezone: canonicalTimezone,
        iso,
        formatted,
      };

      return {
        content: [
          {
            type: "text",
            text: `Current time in ${canonicalTimezone}: ${formatted} (${iso})`,
          },
        ],
        structuredContent,
      };
    },
  );

  return server;
}

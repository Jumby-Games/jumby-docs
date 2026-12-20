import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) => Response.json({
  name: "Jumby",
  url: "https://mcp.jumby.games/mcp",
  transport: "streamable-http",
  documentation: new URL("/", site),
  llms: new URL("/llms.txt", site),
  llmsFull: new URL("/llms-full.txt", site),
  skills: new URL("/.well-known/jumby-skills.json", site),
  quickstart: new URL("/quickstart/", site),
  promptLibrary: new URL("/prompt-library.md", site),
  playground: new URL("/sdk-playground/", site),
}, { headers: { "Content-Type": "application/json; charset=utf-8" } });

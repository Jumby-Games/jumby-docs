import type { APIRoute } from "astro";
import guide from "../../content/docs/agent-skills.md?raw";

export const GET: APIRoute = ({ site }) => {
  const layers = { platform: [], renderer: [], craft: [], quality: [] } as Record<string, {
    slug: string;
    description: string;
  }[]>;
  for (const [, category, slug, description] of guide.matchAll(/^\| `([^\x60]+)` \| `([^\x60]+)` \| (.+) \|$/gm)) {
    layers[category].push({ slug, description });
  }

  return Response.json({
    documentation: new URL("/agent-skills/", site),
    promptLibrary: new URL("/prompt-library.md", site),
    layers,
    discovery: {
      cli: { list: "jumby skills list --json", read: "jumby skills read <slug> [file...] [--json]" },
      mcp: { url: "https://mcp.jumby.games/mcp", list: "list_skills", read: "read_skill" },
    },
  }, { headers: { "Content-Type": "application/json; charset=utf-8" } });
};

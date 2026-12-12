import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

export const GET: APIRoute = async ({ site }) => {
  const docs = await getCollection("docs");
  const links = docs
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(({ id, data }) => {
      const url = new URL(`/markdown/${id}.md`, site);
      return `- [${data.title}](${url}): ${data.description}`;
    });

  return new Response(
    [
      "# Jumby developer documentation",
      "",
      "> Build and publish browser games on Jumby.",
      "",
      "## Documentation",
      "",
      ...links,
      "",
    ].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
};

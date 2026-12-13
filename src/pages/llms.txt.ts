import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { compareDocs } from "../docs-navigation.mjs";

export const GET: APIRoute = async ({ site }) => {
  const docs = await getCollection("docs");
  const links = docs
    .sort(compareDocs)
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

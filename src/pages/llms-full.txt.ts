import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { compareDocs } from "../docs-navigation.mjs";
import { exportMarkdown } from "../export-markdown.mjs";

export const GET: APIRoute = async ({ site }) => {
  const docs = await getCollection("docs");
  const sections = docs
    .sort(compareDocs)
    .map(({ id, data, body }) => {
      const url = new URL(id === "index" ? "/" : `/${id}/`, site);
      return [`# ${data.title}`, `Source: ${url}`, exportMarkdown(body ?? "").trim()].join("\n\n");
    });

  return new Response(sections.join("\n\n---\n\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};

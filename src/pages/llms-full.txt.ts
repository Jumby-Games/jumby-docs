import type { APIRoute } from "astro";
import { getCollection } from "astro:content";

export const GET: APIRoute = async ({ site }) => {
  const docs = await getCollection("docs");
  const sections = docs
    .sort((a, b) => (a.id === "index" ? -1 : b.id === "index" ? 1 : a.id.localeCompare(b.id)))
    .map(({ id, data, body }) => {
      const url = new URL(id === "index" ? "/" : `/${id}/`, site);
      return [`# ${data.title}`, `Source: ${url}`, body?.trim()].join("\n\n");
    });

  return new Response(sections.join("\n\n---\n\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};

import type { APIRoute, GetStaticPaths } from "astro";
import { exportMarkdown } from "../../export-markdown.mjs";

const sources = import.meta.glob<string>("../../content/docs/*.{md,mdx}", {
  eager: true,
  import: "default",
  query: "?raw",
});

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(sources).map(([path, markdown]) => ({
    params: { slug: path.split("/").at(-1)!.replace(/\.mdx?$/, "") },
    props: { markdown: exportMarkdown(markdown) },
  }));

export const GET: APIRoute = ({ props }) =>
  new Response(props.markdown, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });

import type { APIRoute, GetStaticPaths } from "astro";

const sources = import.meta.glob<string>("../../content/docs/*.md", {
  eager: true,
  import: "default",
  query: "?raw",
});

export const getStaticPaths: GetStaticPaths = () =>
  Object.entries(sources).map(([path, markdown]) => ({
    params: { slug: path.split("/").at(-1)!.slice(0, -3) },
    props: { markdown },
  }));

export const GET: APIRoute = ({ props }) =>
  new Response(props.markdown, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });

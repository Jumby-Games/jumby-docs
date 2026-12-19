import type { APIRoute } from "astro";
import referenceHtml from "../../examples/orb-dash/index.html?raw";

export const GET: APIRoute = () => new Response(
  referenceHtml
    .replace(
      /<script src="https:\/\/runtime\.jumby\.app\/[^"]+"><\/script>\s*<script src="\.\/jumby-game-id\.js"><\/script>/,
      '<script src="/playground/mock-sdk.js"></script>',
    )
    .replace('src="./main.js"', 'src="/playground/main.js"'),
  { headers: { "Content-Type": "text/html; charset=utf-8" } },
);

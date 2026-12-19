import type { APIRoute } from "astro";
import game from "../../examples/orb-dash/main.js?raw";

export const GET: APIRoute = () => new Response(game, {
  headers: { "Content-Type": "text/javascript; charset=utf-8" },
});

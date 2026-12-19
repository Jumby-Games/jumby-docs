import type { APIRoute } from "astro";
import sdk from "../../examples/orb-dash/mock-sdk.js?raw";

export const GET: APIRoute = () => new Response(sdk, {
  headers: { "Content-Type": "text/javascript; charset=utf-8" },
});

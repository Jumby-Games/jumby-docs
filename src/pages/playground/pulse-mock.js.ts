import type { APIRoute } from "astro";
import script from "../../examples/pulse-break/mock-sdk.js?raw";
export const GET: APIRoute = () => new Response(script, { headers: { "Content-Type": "text/javascript; charset=utf-8" } });

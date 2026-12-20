import type { APIRoute } from "astro";
import html from "../../examples/pulse-break/index.html?raw";

export const GET: APIRoute = () => new Response(html
  .replace('<script src="./jumby-game-id.js"></script>', "")
  .replace('src="https://runtime.jumby.app/sdk/v1/jumby-sdk.global.js"', 'src="/playground/pulse-mock.js"')
  .replace('src="./main.js"', 'src="/playground/main.js"'),
  { headers: { "Content-Type": "text/html; charset=utf-8" } });

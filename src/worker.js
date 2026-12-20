const discovery = [
  '</llms.txt>; rel="describedby"; type="text/plain"',
  '</.well-known/mcp.json>; rel="service-desc"; type="application/json"',
  '</.well-known/jumby-skills.json>; rel="describedby"; type="application/json"',
];

function acceptsMarkdown(header) {
  return header?.split(",").some((range) => {
    const [mediaType, ...parameters] = range.toLowerCase().split(";").map((value) => value.trim());
    const quality = parameters.find((value) => /^q\s*=/.test(value));
    return mediaType === "text/markdown" && (!quality || Number(quality.split("=")[1]) > 0);
  });
}

function varyOnAccept(headers) {
  const vary = headers.get("Vary")?.toLowerCase().split(",").map((value) => value.trim()) ?? [];
  if (!vary.includes("accept") && !vary.includes("*")) headers.append("Vary", "Accept");
}

export default {
  async fetch(request, { ASSETS }) {
    const url = new URL(request.url);
    const moved = { "/playground": "/sdk-playground/", "/playground/": "/sdk-playground/", "/playground/orb-dash.html": "/playground/pulse-break.html", "/custom-prompt/": "/prompt-library/", "/custom-prompt": "/prompt-library/", "/prompts/": "/prompt-library/", "/prompts": "/prompt-library/" };
    if (["GET", "HEAD"].includes(request.method) && moved[url.pathname]) {
      return Response.redirect(new URL(moved[url.pathname] + url.search, url), 301);
    }
    const [, slug] = url.pathname.match(/^\/([a-z0-9-]+)?\/?$/) ?? [];
    if (!["GET", "HEAD"].includes(request.method) || (!slug && url.pathname !== "/")) {
      return ASSETS.fetch(request);
    }

    const markdownUrl = new URL(url);
    markdownUrl.pathname = `/${slug ?? "index"}.md`;
    const alternate = `<${markdownUrl.pathname}>; rel="alternate"; type="text/markdown"`;

    if (acceptsMarkdown(request.headers.get("Accept"))) {
      const markdown = await ASSETS.fetch(new Request(markdownUrl, request));
      if (markdown.ok || markdown.status === 304) {
        const response = new Response(markdown.body, markdown);
        response.headers.set("Content-Type", "text/markdown; charset=utf-8");
        varyOnAccept(response.headers);
        return response;
      }
    }

    const asset = await ASSETS.fetch(request);
    const response = new Response(asset.body, asset);
    varyOnAccept(response.headers);
    if (response.ok && response.headers.get("Content-Type")?.startsWith("text/html")) {
      const markdown = await ASSETS.fetch(new Request(markdownUrl, { method: "HEAD" }));
      for (const link of markdown.ok ? [alternate, ...discovery] : discovery) {
        response.headers.append("Link", link);
      }
    }
    return response;
  },
};

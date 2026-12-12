import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://docs.jumby.gg",
  trailingSlash: "always",
  integrations: [
    starlight({
      title: "Jumby Docs",
      description: "Build and publish browser games on Jumby.",
      favicon: "/favicon.svg",
      customCss: ["./src/styles.css"],
      social: [
        { icon: "github", label: "GitHub", href: "https://github.com/Jumby-Games" },
      ],
      sidebar: [
        {
          label: "Getting started",
          items: ["quickstart", "publishing"],
        },
        {
          label: "Reference",
          items: ["game-sdk", "iframe-bridge", "cli"],
        },
        {
          label: "AI agents",
          items: ["mcp", "agent-skills"],
        },
      ],
    }),
  ],
});

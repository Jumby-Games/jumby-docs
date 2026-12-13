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
      components: {
        Banner: "./src/components/DocActions.astro",
        Hero: "./src/components/LandingHero.astro",
        SocialIcons: "./src/components/JumbyLinks.astro",
      },
      sidebar: [
        {
          label: "Getting started",
          items: ["quickstart", "cookbook", "troubleshooting", "publishing"],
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

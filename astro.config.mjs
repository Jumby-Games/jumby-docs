import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://docs.jumby.gg",
  trailingSlash: "always",
  integrations: [
    starlight({
      title: "Jumby Docs",
      description: "Build and publish browser games on Jumby.",
      favicon: "/brand/jumby-mascot-avatar.png",
      customCss: ["./src/styles.css"],
      components: {
        Banner: "./src/components/DocActions.astro",
        Hero: "./src/components/LandingHero.astro",
        SocialIcons: "./src/components/JumbyLinks.astro",
        SiteTitle: "./src/components/SiteTitle.astro",
        ThemeProvider: "./src/components/ThemeProvider.astro",
        ThemeSelect: "./src/components/ThemeSelect.astro",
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

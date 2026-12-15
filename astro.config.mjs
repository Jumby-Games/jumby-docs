import starlight from "@astrojs/starlight";
import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";
import { sidebar } from "./src/docs-navigation.mjs";

export default defineConfig({
  site: "https://jumby-docs.spryntworks-support.workers.dev",
  trailingSlash: "always",
  integrations: [
    starlight({
      title: "Jumby Docs",
      description: "Build and publish browser games on Jumby.",
      favicon: "/brand/jumby-mascot-avatar.png",
      customCss: ["./src/styles.css"],
      components: {
        Hero: "./src/components/LandingHero.astro",
        PageTitle: "./src/components/PageTitle.astro",
        SocialIcons: "./src/components/JumbyLinks.astro",
        SiteTitle: "./src/components/SiteTitle.astro",
        ThemeProvider: "./src/components/ThemeProvider.astro",
        ThemeSelect: "./src/components/ThemeSelect.astro",
      },
      sidebar,
    }),
    mdx(),
  ],
});

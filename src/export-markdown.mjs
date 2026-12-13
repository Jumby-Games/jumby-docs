export function exportMarkdown(source) {
  return source
    .replace(/^import \{ Tabs, TabItem \} from "@astrojs\/starlight\/components";\n+/m, "")
    .replace(/^<TabItem label="([^"]+)">\s*$/gm, "**$1**\n")
    .replace(/^<\/?(?:Tabs|TabItem|CopyPrompt)>\n?/gm, "")
    .replace(/^import CopyPrompt from "\.\.\/\.\.\/components\/CopyPrompt\.astro";\n+/m, "");
}

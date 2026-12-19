export function exportMarkdown(source) {
  return source
    .replace(/^import \{ Tabs, TabItem \} from "@astrojs\/starlight\/components";\n+/m, "")
    .replace(/^<TabItem label="([^"]+)">\s*$/gm, "**$1**\n")
    .replace(/^<\/?(?:Tabs|TabItem|CopyPrompt)>\n?/gm, "")
    .replace(/^import (CopyPrompt|SdkPlayground|PromptBuilder) from "\.\.\/\.\.\/components\/\1\.astro";\n+/gm, "")
    .replace(/^<(?:SdkPlayground|PromptBuilder)\s*\/>(?:\n\n|\n|$)/gm, "");
}

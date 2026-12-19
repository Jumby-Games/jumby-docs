import { libraryMarkdown } from "./prompt-library.mjs";

export function exportMarkdown(source) {
  return source
    .replace(/^import \{ Tabs, TabItem \} from "@astrojs\/starlight\/components";\n+/m, "")
    .replace(/^<TabItem label="([^"]+)">\s*$/gm, "**$1**\n")
    .replace(/^<\/?(?:Tabs|TabItem|CopyPrompt)>\n?/gm, "")
    .replace(/^import (CopyPrompt|SdkPlayground|PromptLibrary) from "\.\.\/\.\.\/components\/\1\.astro";\n+/gm, "")
    .replace(/^<PromptLibrary\s*\/>/gm, libraryMarkdown())
    .replace(/^<SdkPlayground\s*\/>(?:\n\n|\n|$)/gm, "");
}

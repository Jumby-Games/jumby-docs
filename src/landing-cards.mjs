export const landingCards = {
  start: [
    { slug: "quickstart", title: "Quickstart", icon: "rocket", description: "Connect your agent, playtest, and publish in three steps." },
    { slug: "concepts", title: "Concepts", icon: "islands", description: "How your game, the SDK, and the player fit together." },
    { slug: "sdk-playground", title: "SDK Playground", icon: "joystick", description: "Play Pulse Break and trace every platform call." },
  ],
  ai: [
    { slug: "mcp", title: "MCP tools", icon: "plug", description: "Connect your coding agent to Jumby." },
    { slug: "agent-skills", title: "Agent Skills", icon: "book", description: "Give your agent the right knowledge, on demand." },
    { slug: "prompt-library", title: "Prompt Library", icon: "cards", description: "Ready-to-copy ideas, polish passes, and fixes." },
  ],
  gameplay: [
    { slug: "player-integration", title: "Player integration", icon: "gamepad" },
    { slug: "loading-and-splash", title: "Loading screens & splash", icon: "hourglass" },
    { slug: "saves-and-economy", title: "Saves & economy", icon: "coins" },
    { slug: "levels", title: "Levels", icon: "flag" },
    { slug: "leaderboards", title: "Leaderboards", icon: "trophy" },
    { slug: "rewarded-ads", title: "Rewarded ads", icon: "gift" },
    { slug: "multiplayer", title: "Multiplayer", icon: "players" },
  ],
  ship: [
    { slug: "publishing", title: "Publishing", icon: "portal", description: "Take a private draft live, or roll back a release." },
    { slug: "analytics", title: "Studio Analytics", icon: "chart", description: "Understand starts, replays, and runtime health." },
  ],
  reference: [
    { slug: "game-sdk", title: "Game SDK", icon: "cube" },
    { slug: "iframe-bridge", title: "Iframe bridge", icon: "bridge" },
    { slug: "cli", title: "CLI commands", icon: "terminal" },
    { slug: "troubleshooting", title: "Troubleshooting", icon: "terminal" },
    { slug: "rate-limits", title: "Rate limits", icon: "bridge" },
    { slug: "changelog", title: "Changelog", icon: "book" },
  ],
};

export function landingCardsMarkdown(group) {
  return landingCards[group].map(({ slug, title, description }) =>
    `- [${title}](/${slug}/)${description ? ` ${description}` : ""}`
  ).join("\n");
}

export const sidebar = [
  {
    label: "Start",
    items: [{ label: "Overview", slug: "index" }, "concepts", "quickstart"],
  },
  {
    label: "Build with AI",
    items: ["mcp", "agent-skills", "prompt-library"],
  },
  { label: "SDK Playground", slug: "sdk-playground", badge: { text: "Live", variant: "success" } },
  {
    label: "Gameplay & SDK",
    collapsed: true,
    items: ["player-integration", "loading-and-splash", "saves-and-economy", "levels", "leaderboards", "rewarded-ads", "multiplayer"],
  },
  {
    label: "Ship & Grow",
    items: ["publishing", "analytics"],
  },
  {
    label: "Reference",
    items: ["game-sdk", "iframe-bridge", "cli", "troubleshooting", "rate-limits", "changelog"],
  },
];

export const order = sidebar.flatMap((group) => (group.items ?? [group]).map((item) => typeof item === "string" ? item : item.slug));

export function compareDocs(a, b) {
  const rank = (id) => order.includes(id) ? order.indexOf(id) : order.length;
  return rank(a.id) - rank(b.id) || a.id.localeCompare(b.id);
}

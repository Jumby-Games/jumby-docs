export const sidebar = [
  {
    label: "Getting started",
    items: ["quickstart", "agent-skills", "mcp"],
  },
  {
    label: "Guides",
    items: [
      "player-integration",
      "loading-and-splash",
      "saves-and-economy",
      "levels",
      "leaderboards",
      "rewarded-ads",
      "multiplayer",
      "publishing",
      "analytics",
    ],
  },
  {
    label: "Reference",
    items: ["game-sdk", "iframe-bridge", "cli"],
  },
];

const order = ["index", ...sidebar.flatMap(({ items }) => items)];

export function compareDocs(a, b) {
  const rank = (id) => order.includes(id) ? order.indexOf(id) : order.length;
  return rank(a.id) - rank(b.id) || a.id.localeCompare(b.id);
}

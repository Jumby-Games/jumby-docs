export const sidebar = [
  {
    label: "Getting started",
    items: ["quickstart", "agent-skills", "mcp"],
  },
  {
    label: "Guides",
    items: [
      "loading-and-splash",
      "saves-and-economy",
      "leaderboards",
      "rewarded-ads",
      "multiplayer",
      "cookbook",
      "publishing",
      "troubleshooting",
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

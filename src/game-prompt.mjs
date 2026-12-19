export const genres = ["Arcade", "Puzzle", "Platformer", "Endless Runner", "Strategy"];

export const renderers = {
  "Vanilla JS": "jumby-vanilla-dom-development",
  Phaser: "jumby-phaser-development",
  PixiJS: "jumby-pixi-development",
  React: "jumby-react-development",
};

export const features = {
  Levels: ["levels", "/levels/"],
  Leaderboards: [null, "/leaderboards/"],
  "Saves & Economy": [null, "/saves-and-economy/"],
  "Rewarded Ads": [null, "/rewarded-ads/"],
  Multiplayer: ["jumby-multiplayer", "/multiplayer/"],
  "Loading & Splash": ["jumby-loading-and-splash", "/loading-and-splash/"],
  "Mobile Polish": ["jumby-mobile-performance-and-audio", null],
};

export function buildGamePrompt(genre, renderer, selected = []) {
  if (!genres.includes(genre) || !Object.hasOwn(renderers, renderer)) {
    throw new Error("Choose a supported genre and renderer.");
  }
  const chosen = Object.entries(features).filter(([label]) => selected.includes(label));
  const skills = [
    "jumby-game-development",
    "jumby-sdk-integration",
    renderers[renderer],
    "jumby-core-feel-and-retention",
    "jumby-game-validation",
    ...chosen.map(([, [skill]]) => skill).filter(Boolean),
  ];
  const guides = chosen.flatMap(([, [, path]]) => path ? [`https://docs.jumby.games${path}`] : []);

  return [
    `Build a playable ${genre.toLowerCase()} browser game for Jumby using ${renderer}. Pick a small, original idea and tell me what you chose.`,
    "Start with https://docs.jumby.games/llms.txt for the SDK and playtest contract.",
    `Read these Jumby skills with MCP read_skill or the local jumby skills read command: ${skills.join(", ")}.`,
    chosen.length ? `Include: ${chosen.map(([label]) => label).join(", ")}.` : "",
    guides.length ? `Follow these feature guides: ${guides.join(", ")}` : "",
    "Ship a title screen, a complete scoring loop, a win or fail state, replay, and keyboard and touch controls. Handle SDK lifecycle, pause, and mute.",
    "Play a full run in the Jumby player and fix all validation issues. Ask before publishing, then report the play URL, controls, and anything you could not verify.",
  ].filter(Boolean).join("\n\n");
}

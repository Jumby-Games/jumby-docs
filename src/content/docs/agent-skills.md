---
title: Agent Skills
description: Use four layers of Jumby skills to build, polish, and debug a browser game.
---

```text
https://mcp.jumby.games/mcp
```

The hosted MCP server and the [Jumby CLI](/cli/#agent-skills) offer the same skills on demand. There is no separate skill pack to install.

## Use skills in your AI client

1. [Connect Jumby MCP and sign in](/mcp/).
2. Ask your agent to call `list_skills` and use `category`, `tags`, and `whenToUse` to choose the skill that matches your task.
3. Have it call `read_skill` with the skill's `slug` to get the full Markdown instructions. If it needs a path from `referencedFiles`, pass it in the optional `files` array. For example: `{ "slug": "jumby-game-validation", "files": ["player-funnel.md"] }`.

If you have a player-visible problem but don't know which skill to use, open [`fix-my-game`](/mcp/#mcp-prompts) or read `jumby-skill-router`. Describe the symptom, device, and scene; use the recommended section and retest the same case.

## Use skills in your terminal

```sh
jumby skills list --json
jumby skills read <slug> [file...] [--json]
```

No login needed. Use `jumby skills list --json` to see `category` and `tags`; add paths after the slug to read referenced files.

## Four layers

Start with **platform** for the Jumby contract and **renderer** for your game stack. Use **craft** for how it looks, sounds, and feels, and **quality** for specific gameplay systems, validation, or symptom-driven triage.

| Category | Skill | Use it for |
| --- | --- | --- |
| `platform` | `jumby-game-development` | Project structure and runtime expectations. |
| `platform` | `jumby-sdk-integration` | SDK initialization, lifecycle, and shell controls. |
| `platform` | `jumby-game-publishing` | Builds and releases. |
| `platform` | `jumby-cli-usage` | Scaffolding, local playtest, validation, and CLI publishing. |
| `renderer` | `jumby-vanilla-dom-development` | Plain HTML, CSS, JavaScript, and canvas. |
| `renderer` | `jumby-phaser-development` | Phaser scenes and SDK integration. |
| `renderer` | `jumby-pixi-development` | PixiJS rendering and assets. |
| `renderer` | `jumby-react-development` | React and SDK lifecycle. |
| `craft` | `jumby-art-direction-and-3d-readability` | Legible threats, art direction, and lighting (`art-direction`, `visual-readability`, `lighting`, `3d`). |
| `craft` | `jumby-mobile-performance-and-audio` | Frame budgets, touch controls, and sound (`mobile`, `performance`, `touch`, `web-audio`). |
| `craft` | `jumby-core-feel-and-retention` | Responsive controls, onboarding, and replay (`game-feel`, `onboarding`, `retention`, `replayability`). |
| `quality` | `jumby-loading-and-splash` | Loading progress and splash handoff. |
| `quality` | `levels` | Progression and daily challenges. |
| `quality` | `jumby-multiplayer` | Rooms and matchmaking. |
| `quality` | `jumby-game-validation` | Validate builds, diagnose player drop-off, and verify hosted play. |
| `quality` | `jumby-skill-router` | Translate a player symptom into a guide and focused playtest. |

**Next step:** [Connect Jumby MCP](/mcp/).

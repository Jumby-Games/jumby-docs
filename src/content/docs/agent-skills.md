---
title: Agent Skills
description: Discover and read the same 12 bundled Jumby skills from the CLI or MCP.
---

```text
https://jumby-mcp.spryntworks-support.workers.dev/mcp
```

The hosted MCP server and the [Jumby CLI](/cli/#agent-skills) offer the same 12 bundled skills on demand. There is no separate skill pack to install.

## Use skills in your AI client

1. [Connect Jumby MCP and sign in](/mcp/).
2. Ask your agent to call `list_skills` and choose the skill that matches your task.
3. Have it call `read_skill` with the skill's `slug` to get the full Markdown instructions. If it needs a path from `referencedFiles`, pass it in the optional `files` array. For example: `{ "slug": "jumby-game-validation", "files": ["player-funnel.md"] }`.

If your client has an MCP prompt picker, you can also start a [skill-backed workflow](/mcp/#mcp-prompts) there. The prompt includes the relevant guidance; you don't need to fetch that skill separately.

## Use skills in your terminal

```sh
jumby skills list [--json]
jumby skills read <slug> [file...] [--json]
```

No login needed. Pick a slug from the list and read its Markdown; add paths from its referenced files to include them.

## Skill catalog

| Skill | Use it for |
| --- | --- |
| `jumby-game-development` | Plan and build a browser game with the expected project structure and runtime constraints. |
| `jumby-sdk-integration` | Wire in the mandatory SDK and game lifecycle. |
| `jumby-vanilla-dom-development` | Build a game with plain HTML, CSS, and JavaScript. |
| `jumby-phaser-development` | Build a Phaser game with the Jumby SDK. |
| `jumby-pixi-development` | Build a PixiJS game with the Jumby SDK. |
| `jumby-react-development` | Build a React game with the Jumby SDK. |
| `jumby-loading-and-splash` | Report loading progress and hand off from the splash screen. |
| `levels` | Add level progression with the Jumby SDK. |
| `jumby-multiplayer` | Add real-time multiplayer rooms. |
| `jumby-game-validation` | Check assets, build output, and runtime behavior before a release. |
| `jumby-game-publishing` | Prepare a release and publish with the CLI. |
| `jumby-cli-usage` | Scaffold, run, validate, and publish games with the CLI. |

**Next step:** [Connect Jumby MCP](/mcp/).

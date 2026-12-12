---
title: Agent Skills
description: Choose a Jumby skill pack and use it with the CLI and MCP server.
---

Jumby skills are instructions for coding agents such as Claude Code, Cursor, and Codex. The skill packs are maintained in [jumby-skills](https://github.com/Jumby-Games/jumby-skills). Follow the instructions in the skill repository and your agent's workflow for loading a skill.

## Skill catalog

| Skill | Use it for |
| --- | --- |
| `jumby-game-development` | Plan and build a browser game with the expected project structure and runtime constraints. |
| `jumby-sdk-integration` | Wire in the mandatory SDK and game lifecycle. |
| `jumby-phaser-development` | Build a Phaser game with the Jumby SDK. |
| `jumby-pixi-development` | Build a PixiJS game with the Jumby SDK. |
| `jumby-game-validation` | Check assets, build output, and runtime behavior before a release. |
| `jumby-game-publishing` | Prepare a release and publish with the CLI. |

## Agent workflow

1. Read the relevant skills and [Quickstart](/quickstart/). Scaffold the project with the CLI or integrate an existing game.
2. Follow the [v1 SDK reference](/game-sdk/) rather than copying pre-v1 scaffold calls. Initialize once, report lifecycle in order, and register engine pause, resume, and mute handlers using `jumby.on`.
3. Store progress through `jumby.save`; do not patch browser storage. Treat ads, login, sharing, analytics, and leaderboards as optional. Keep ad-network code and account credentials out of the game.
4. Play standalone with `jumby dev --no-shell`. Separately test the [v1 iframe contract](/iframe-bridge/) in a compatible player shell, including unavailable capabilities and guest behavior. Build and fix validation failures.
5. Use [MCP tools](/mcp/) to look up docs, requirements, or build status. Follow the [publishing checklist](/publishing/) and publish only with `jumby publish`.

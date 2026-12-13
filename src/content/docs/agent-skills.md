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
2. Follow the [v1 SDK reference](/game-sdk/). Initialize once, report lifecycle in order, and register engine pause, resume, and mute handlers using `jumby.on`. For a custom loader, paint it before handing off with `ready()`.
3. Store progress through `jumby.save`; do not patch browser storage. Treat ads, login, sharing, analytics, and leaderboards as optional. Keep ad-network code and account credentials out of the game.
4. Use `jumby dev` to test the [v1 iframe contract](/iframe-bridge/) and `jumby dev --no-shell` for standalone play. Verify guest behavior, loading, and touch controls in the hosted player. If using leaderboards, render the scores in the game UI. Build and fix validation failures.
5. Use [MCP tools](/mcp/) to look up docs, requirements, or build status. Follow the [publishing checklist](/publishing/) and publish only with `jumby publish`.

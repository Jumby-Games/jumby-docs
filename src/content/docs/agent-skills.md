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
2. Implement gameplay and wire in the SDK. A game is not publishable until the mandatory SDK and lifecycle are integrated.
3. Use `jumby dev` to test in the local runtime. Fix validation failures and check the production build.
4. Use [MCP tools](/mcp/) to look up docs, requirements, or build status. Publish only with `jumby publish`.

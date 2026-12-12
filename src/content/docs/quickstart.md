---
title: Quickstart
description: Scaffold a Jumby game, test it locally, and publish with the CLI.
---

## 1. Install the CLI and scaffold a game

Install [Node.js and npm](https://nodejs.org/) first, then run:

```sh
npm install -g @jumby/cli
jumby init my-game
cd my-game
```

By default, `jumby init` creates a minimal Vite and TypeScript project with `index.html`, `src/main.ts`, and `jumby.config.json`. The Game SDK is wired up, but the scaffold does not choose a rendering engine. You can build with HTML5 Canvas, Phaser, or PixiJS.

To integrate an existing project, run `jumby init` from its root. The CLI adds `jumby.config.json` and installs the SDK without changing your game code. Wire the [SDK initialization and lifecycle](/game-sdk/) into your game before publishing.

## 2. Run and validate

```sh
jumby dev
```

Use the local runtime to play the game and check initialization, the ready state, and lifecycle behavior such as pausing and resuming. Then validate and build from the project root:

```sh
jumby validate
jumby build
```

Address any errors about the SDK, configuration, entry point, or assets before publishing. See the [publishing checklist](/publishing/).

## 3. Sign in and publish

```sh
jumby login
jumby publish
```

Publishing runs validation and creates the production build for upload. Once the release is published, use its public game URL to play and share it. Use Studio to review build history and publishing status.

Using a coding agent? Give it the [Jumby Agent Skills](/agent-skills/) for the local workflow and connect [Jumby MCP](/mcp/) for platform lookups.

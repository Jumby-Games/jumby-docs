---
title: Jumby developer docs
description: Build, test, and publish browser games on Jumby with the SDK, CLI, and AI agent tools.
template: splash
hero:
  title: Build games for Jumby
  tagline: Run your browser game in the Jumby player, connect it to the SDK, and publish it from your terminal.
  actions:
    - text: Read the quickstart
      link: /quickstart/
    - text: SDK reference
      link: /game-sdk/
      variant: secondary
---

## Getting started

- [Quickstart](/quickstart/) Scaffold a TypeScript game and open it in the local player shell.
- [Agent Skills](/agent-skills/) Give your coding agent reusable workflows for building and testing Jumby games.
- [MCP tools](/mcp/) Let your agent look up SDK documentation and inspect build status.

## Guides

- [Loading screens & splash](/loading-and-splash/) Report progress or hand off to your own loader.
- [Saves & economy](/saves-and-economy/) Store player progress, currencies, items, and upgrades.
- [Leaderboards](/leaderboards/) Submit scores and show rankings inside your game.
- [Rewarded ads](/rewarded-ads/) Offer an optional ad and grant a reward only when it completes.
- [Multiplayer](/multiplayer/) Match with another player, share an invite, or synchronize room state.
- [Cookbook](/cookbook/) Copy a rewarded continue, custom loader, leaderboard, or daily streak.
- [Publishing](/publishing/) Set your cover art in Studio and release a build with `jumby publish`.
- [Troubleshooting](/troubleshooting/) Fix silent audio, iframe overflow, missing saves, and stalled loading.

## Reference

- [Game SDK](/game-sdk/) Initialize the SDK and handle lifecycle events and player controls.
- [Iframe bridge](/iframe-bridge/) Inspect the handshake and messages between the game and player.
- [CLI commands](/cli/) Run, build, and validate your project from the terminal.

## Project repositories

The public developer tools live in five [Jumby-Games](https://github.com/Jumby-Games) repositories: [jumby-sdk](https://github.com/Jumby-Games/jumby-sdk) (SDK and protocol package), [jumby-cli](https://github.com/Jumby-Games/jumby-cli), [jumby-docs](https://github.com/Jumby-Games/jumby-docs), [jumby-skills](https://github.com/Jumby-Games/jumby-skills), and [jumby-templates](https://github.com/Jumby-Games/jumby-templates). The player, Studio, API, and hosted MCP server live in the private `jumby-core` repository.

Read the [Markdown index](/llms.txt) or [download all guides as text](/llms-full.txt).

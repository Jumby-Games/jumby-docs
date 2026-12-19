---
title: Concepts
description: The game, the SDK, and the player shell — how Jumby fits together.
---

```text
Your game → Game SDK → Jumby player
                 ↳ saves, ads, leaderboards, multiplayer
```

Your game owns the experience. Jumby handles the platform around it.

## Game

A static web build: an `index.html` and relative assets. Start with plain HTML and JavaScript, or bring your own engine.

## Game SDK

The bridge between your game and Jumby. Report when your game is ready, starts, ends, or replays; use optional features only when your game needs them.

## Player shell

Jumby loads your game in an isolated iframe. The shell handles the loading screen, pause, audio controls, identity, and ads; your game responds to its events.

## Creator tools

Connect an AI coding agent through [MCP](/mcp/), or work locally with the [CLI](/cli/). Both create the same game artifact and use the same SDK contract.

## Playtest and release

A private Playtest draft is not a public release. Iterate with feedback, then promote an approved build to a shareable live game.

**Next step:** [Build your first game](/quickstart/).

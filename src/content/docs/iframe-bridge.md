---
title: Iframe bridge protocol
description: Understand the handshake, lifecycle, capabilities, and validation contract between the SDK and player shell.
---

## Participants and trust boundary

The player shell at `jumby.gg` embeds an immutable game build in a restricted iframe, served separately from the main application. The planned delivery origin is `play.jumby.gg`; the host's game origin is configurable. Game code should use [the SDK](/game-sdk/), not hard-code the deployment origin or send its own bridge messages. The game's iframe must not have access to the main application's authenticated session.

## Initialization and message responsibilities

| Stage | Contract |
| --- | --- |
| Initialization | The game initializes the SDK with its game ID. The SDK and player shell establish a validated runtime context and check SDK and protocol compatibility. A missing runtime or incompatible integration is an initialization error. |
| Capability negotiation | The runtime makes the supported capabilities and permitted session context available. A game must not assume an optional capability is present or that a player is signed in. |
| Gameplay | The SDK and player shell communicate [lifecycle events](/game-sdk/#lifecycle) and runtime errors. The shell handles loading and error states, fullscreen, and platform pause and resume controls. |
| Optional requests | The bridge is designed to support analytics, advertising, and saves when those capabilities are available. The platform authorizes the requests; the game does not own the underlying player session or ad reward validation. |

## Message validation

- Treat game code and its messages as untrusted. Validate the origin, message schema, and authorization for every message exchanged across the boundary.
- Apply per-game authorization and rate limits. Keep runtime credentials short-lived and never embed privileged credentials in game builds.
- Validate SDK initialization, protocol compatibility, and lifecycle behavior in a test runtime, not just by inspecting the bundle.

This page documents the behavioral contract. For exact wire types, use the protocol package in [jumby-sdk](https://github.com/Jumby-Games/jumby-sdk) for the version you are integrating. The v1 product specification does not define transport details, message envelopes, or error codes.

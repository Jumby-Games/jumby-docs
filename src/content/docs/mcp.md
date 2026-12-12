---
title: MCP tools
description: Use the hosted Jumby MCP server for documentation, requirements, game records, and build status.
---

Jumby's hosted MCP server is at `mcp.jumby.gg`. MCP gives coding agents structured access to Jumby platform services. Use the [CLI](/cli/) for work that runs in the local project, including v1 publishing.

## Tool catalog

| Tool | Purpose |
| --- | --- |
| `list_games` | List the creator's games. |
| `get_game` | Retrieve information about a game. |
| `create_game` | Create a game record, not a release. |
| `update_game` | Update game metadata. |
| `get_game_requirements` | Retrieve game and publishing requirements. |
| `get_sdk_documentation` | Retrieve the SDK documentation in machine-readable form. |
| `validate_game` | Start or retrieve platform validation where available; use `jumby validate` for local checks. |
| `get_build_status` | Check the status of a build. |
| `get_publish_status` | Check the status of a release started through the CLI. |
| `publish_game` | Listed in the product specification, but not a v1 publishing entry point. Use `jumby publish`. |

Use the schemas exposed by the server for parameters and return values. Platform operations are subject to authentication and permissions, rate limits, and audit logging. The hosted server shares platform services with the API and Studio.

## Documentation source

The content is available as plain Markdown under `src/content/docs/` in [jumby-docs](https://github.com/Jumby-Games/jumby-docs). The same files are exported as [raw Markdown](/llms.txt) on the docs site, including the [SDK reference](/markdown/game-sdk.md). Clients can read these without scraping rendered pages.

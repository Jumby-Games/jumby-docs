---
title: MCP tools
description: Use the hosted Jumby MCP server for documentation, requirements, game records, and build status.
---

```json
{ "mcpServers": { "jumby": { "url": "https://mcp.jumby.gg/mcp" } } }
```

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

Use the server's schemas and your client's authentication flow. Platform operations are permissioned, rate-limited, and audited.

**Next step:** [Scaffold a game](/quickstart/).

# Atlas OpenAI Plugin

Atlas is packaged as an OpenAI plugin composed from two existing capabilities rather than a parallel system:

1. **Atlas Continuity skill** — continuity, provenance, corrections, typed absence, authority boundaries and the System Architect gate.
2. **Atlas MCP server** — the existing signed-in operational tool surface deployed at `https://endless-technologies.tech/mcp`.

## Architecture boundary

This package owns OpenAI plugin metadata and connection declarations only. Atlas registries, business records, event history, authentication and MCP tool implementations remain owned by the Atlas runtime.

The portable Agent Plugins 1.0 manifest is `plugin.json`. Portable clients discover the production streamable-HTTP connection through `mcp.json`. Older compatible clients use `.codex-plugin/plugin.json` and `.mcp.json`.

No tool implementation, credential or authority is duplicated in this package. The MCP server remains OAuth-protected and applies its own signed-in-user authorization.

## Current package state

Version 0.2.0 directly declares the verified production endpoint:

```text
https://endless-technologies.tech/mcp
```

The production endpoint is reachable and refuses anonymous requests. Its deployed manifest declares OAuth and 29 Atlas tools. Host installation and OAuth completion remain host/account events; this repository declaration does not manufacture a signed-in session.

The historical `plugin_asdk_app...` wrapper path is no longer required for the canonical portable package. A separately managed App binding may still be retained by a host, but it must not replace or contradict the direct production MCP declaration.

## Verification boundary

A complete host verification checks:

- the installed package resolves `mcp.json`;
- OAuth discovery and sign-in complete;
- the 29 tools are discovered;
- representative reads, authorized writes and refusals behave correctly;
- continuity recovery preserves provenance and authority boundaries.

Repository configuration proves the intended connection. Runtime tool discovery and signed-in behavior must still be observed in each target host.

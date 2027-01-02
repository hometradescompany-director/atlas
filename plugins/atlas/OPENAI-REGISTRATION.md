# Atlas OpenAI Connection Verification

Atlas plugin version 0.2.0 declares the production MCP server directly through the portable package:

- plugin manifest: `plugins/atlas/plugin.json`
- MCP declaration: `plugins/atlas/mcp.json`
- production endpoint: `https://endless-technologies.tech/mcp`
- legacy compatibility: `plugins/atlas/.codex-plugin/plugin.json` and `plugins/atlas/.mcp.json`

## Established state

- The production Atlas host is reachable over HTTPS.
- Anonymous `/mcp` access is refused.
- The deployed MCP manifest declares OAuth, SDK 3.7.1 and 29 Atlas tools.
- The plugin package reuses the existing server; it creates no parallel authority or tool implementation.
- The old mandatory `plugin_asdk_app...` registration sequence is superseded by the direct portable `mcp.json` declaration.

## Host verification

After installing or refreshing the plugin in ChatGPT or Codex:

1. Confirm the host loads Atlas plugin version 0.2.0.
2. Complete the existing Atlas OAuth flow.
3. Confirm discovery returns the Atlas tool set.
4. Exercise a representative read.
5. Exercise an authorized write with the normal confirmation boundary.
6. Verify anonymous, invalid-input and unauthorized requests are refused.
7. Verify continuity recovery does not invent missing history.
8. Verify architecture requests prefer the existing Atlas system over duplication.

## Standing

Repository connection state is complete. Runtime authentication and tool mounting remain per-host observations and must be witnessed after a host loads this release. A retrieval or mounting failure must be recorded as a typed absence; it must not silently downgrade the package back to skills-only.

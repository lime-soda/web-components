---
'@lime-soda/mcp-server': patch
---

Fix the component tools, which fail in 0.1.2: the package was published without
the manifest they read. The server also no longer prints startup
text to stdout, which MCP reserves for messages, and reports each component's
path relative to the repository.

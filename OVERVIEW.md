# aaxyat-paseo

Bundles your global `AGENTS.md` rules and 144 curated skills into a single Paseo plugin so any machine or provider receives them without per-CLI manual setup.

## How it works

- On interactive agent session open, the server hook appends your bundled `AGENTS.md` instructions and a compact skill index to the launch prompt, and attaches `list_aaxyat_skills` and `read_aaxyat_skill` agent tools.
- Every bundled skill is also registered as a Paseo `/skill-name` slash command (including `disable-model-invocation` skills such as `/unslop`, `/architect`, `/arena`, `/ketchup`, and `/swarm`), sending the skill instructions and your optional prompt directly to the active agent.
- Adds a workspace panel (`aaxyat-paseo`, also available in Explorer and via Command Center) showing active plugin behavior, global/workspace instruction files, `~/Documents/Agents` status, MCP servers, installed plugins, and a searchable bundled-skills catalog.

## Setup

Open Settings -> Plugins -> aaxyat-paseo (or run `/aaxyat-paseo` in an agent chat) to toggle `AGENTS.md` injection, agent skill tools, the launch skill index, or slash command scope.

## Capabilities and limits

- Configuration lives under Settings -> Plugins -> aaxyat-paseo, slash invocation uses `/<skill-name>`, and diagnostics live in the `aaxyat-paseo` workspace panel.
- Reads only the plugin settings stored on the Paseo host and its bundled skill/instruction text.
- Sends prompts and selected skill contents only to the active Paseo agent provider.
- Skips background agents and history opens.
- Skills that rely on auxiliary scripts or binary assets in their original directory still need those files installed locally if a task executes those helper scripts.

# aaxyat-paseo

A [Paseo](https://paseo.sh/) plugin that injects global `AGENTS.md` rules, 144 curated agent skills, `/skill-name` slash commands, skill agent tools, and a workspace dashboard panel.

## Features

- Global `AGENTS.md` injection via `agent.open.before` on every interactive session open.
- 144 bundled skills, exposed as `/skill-name` slash commands (including `disable-model-invocation` skills such as `/unslop`, `/architect`, `/arena`, `/ketchup`, and `/swarm`) and as `list_aaxyat_skills` / `read_aaxyat_skill` agent tools via `defineAgentTool`.
- Dashboard panel and sidebar screen. Shows workspace and global instruction files, `~/Documents/Agents` durable workspace status, configured plugins and MCP servers, and a searchable skill catalog. Open via `aaxyat-paseo` in the sidebar, the workspace `+` tab / Explorer, `Cmd+K > Open aaxyat-paseo panel`, or `/aaxyat-panel`.
- Settings under `Settings > Plugins > aaxyat-paseo` (or `/aaxyat-paseo`): toggle `AGENTS.md` injection, agent tools, skill index launch, and slash command mode.

## Install

Turn on `Enable plugins` in `Settings > Plugins`, then install from GitHub:

```bash
paseo plugin add git:aaxyat/aaxyat-paseo

# or pin to a release
paseo plugin add git:aaxyat/aaxyat-paseo --ref v0.1.0
```

## Development

```bash
npm install
npm run typecheck
paseo plugin install /absolute/path/to/aaxyat-paseo
paseo plugin reload aaxyat-paseo
```

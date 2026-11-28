# aaxyat-paseo

A [Paseo](https://paseo.sh/) plugin that bundles global `AGENTS.md` instructions, 144 curated agent skills, `/skill-name` slash commands, agent skill tools, and a workspace/sidebar dashboard panel into a single installation.

## Features

- **Global `AGENTS.md` injection**: Appends bundled global agent rules on interactive session open via `agent.open.before`.
- **144 bundled skills**:
  - Exposed as `/<skill-name>` slash commands (including `disable-model-invocation` skills such as `/unslop`, `/architect`, `/arena`, `/ketchup`, and `/swarm`).
  - Exposed as `list_aaxyat_skills` and `read_aaxyat_skill` agent tools via `defineAgentTool`.
- **Dashboard panel & sidebar screen**: View workspace/global instruction files, `~/Documents/Agents` durable workspace status, configured plugins and MCP servers, and a searchable catalog of all 144 skills (open via **aaxyat-paseo** in the sidebar, workspace `+` tab / **Explorer**, **Cmd+K → Open aaxyat-paseo panel**, or `/aaxyat-panel`).
- **Settings**: Toggle `AGENTS.md` injection, agent tools, launch skill index, or slash command mode under **Settings → Plugins → aaxyat-paseo** (or `/aaxyat-paseo`).

## Install

Ensure **Enable plugins** is turned on in Paseo (**Settings → Plugins**), then install from GitHub:

```bash
paseo plugin add git:aaxyat/aaxyat-paseo
```

Or install a tagged release:

```bash
paseo plugin add git:aaxyat/aaxyat-paseo --ref v0.1.0
```

## Development

```bash
npm install
npm run typecheck
paseo plugin install /absolute/path/to/aaxyat-paseo
paseo plugin reload aaxyat-paseo
```
